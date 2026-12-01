import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  Link2,
  LoaderCircle,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Popover } from "@base-ui/react/popover";
import {
  deleteDocument,
  ingestDocumentUrl,
  listDocuments,
  searchDocuments,
  uploadDocument,
  type DocumentRecord,
  type DocumentSearchHit,
} from "@/api/documents";
import { getOrStartChatSession } from "@/api/chat";
import { Button } from "@/components/ui/button";
import { showErrorToast } from "@/lib/error-toast";

const documentsKey = ["documents"] as const;
const MAX_PDF_SIZE = 10 * 1024 * 1024;

function StatusBadge({ status }: { status: DocumentRecord["status"] }) {
  const style = {
    processing:
      "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
    ready:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
    failed: "bg-destructive/10 text-destructive",
  }[status];

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${style}`}
    >
      {status}
    </span>
  );
}

export default function DocumentsPage() {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [inputMode, setInputMode] = useState<"upload" | "url">("upload");
  const [addPopoverOpen, setAddPopoverOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<
    DocumentSearchHit[] | null
  >(null);
  const notifiedDocumentErrors = useRef(new Set<string>());

  const sessionQuery = useQuery({
    queryKey: ["chat-session"],
    queryFn: getOrStartChatSession,
  });
  const documentsQuery = useQuery({
    queryKey: documentsKey,
    queryFn: listDocuments,
    enabled: Boolean(sessionQuery.data),
    refetchInterval: (currentQuery) =>
      currentQuery.state.data?.some(
        (document) => document.status === "processing",
      )
        ? 1500
        : false,
  });

  const uploadMutation = useMutation({
    mutationFn: uploadDocument,
    onSuccess: async () => {
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setAddPopoverOpen(false);
      await queryClient.invalidateQueries({ queryKey: documentsKey });
    },
  });

  const urlMutation = useMutation({
    mutationFn: ingestDocumentUrl,
    onSuccess: async () => {
      setUrl("");
      setAddPopoverOpen(false);
      await queryClient.invalidateQueries({ queryKey: documentsKey });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDocument,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: documentsKey });
      setSearchResults(null);
    },
  });

  const searchMutation = useMutation({
    mutationFn: ({ text }: { text: string }) => searchDocuments(text),
    onSuccess: (results) => setSearchResults(results),
  });

  const documents = documentsQuery.data ?? [];
  useEffect(() => {
    for (const document of documentsQuery.data ?? []) {
      if (document.status !== "failed" || !document.error) continue;
      const errorKey = `${document.id}:${document.error}`;
      if (notifiedDocumentErrors.current.has(errorKey)) continue;
      notifiedDocumentErrors.current.add(errorKey);
      showErrorToast(document.error);
    }
  }, [documentsQuery.data]);

  const readyCount = documents.filter(
    (document) => document.status === "ready",
  ).length;
  const isBusy = uploadMutation.isPending || urlMutation.isPending;

  function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      showErrorToast("Choose a PDF file to upload.");
      return;
    }
    if (file.size > MAX_PDF_SIZE) {
      showErrorToast("PDF files must be 10 MB or smaller.");
      return;
    }

    uploadMutation.mutate(file);
  }

  function handleUrlSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedUrl = url.trim();
    if (!submittedUrl) {
      showErrorToast("Enter a PDF URL.");
      return;
    }
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(submittedUrl);
    } catch {
      showErrorToast("Enter a valid PDF URL.");
      return;
    }
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      showErrorToast("Enter a valid HTTP or HTTPS PDF URL.");
      return;
    }
    urlMutation.mutate(submittedUrl);
  }

  function handleAddDocument(event: FormEvent<HTMLFormElement>) {
    if (inputMode === "upload") {
      void handleUpload(event);
    } else {
      void handleUrlSubmit(event);
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = query.trim();
    if (!text) return;

    searchMutation.mutate({ text });
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 text-left sm:px-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium text-primary">
          <FileText className="size-4" />
          Knowledge base
        </div>
        <h1 className="m-0 text-3xl font-semibold tracking-tight">
          RAG documents
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Add PDF documents from your device or a direct PDF URL. Once indexing
          is ready, search for relevant passages from your chat session.
        </p>
      </header>

      {(sessionQuery.isPending || documentsQuery.isPending) && (
        <div className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" />
          Loading your session documents…
        </div>
      )}

      {(sessionQuery.error || documentsQuery.error) && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
          <span className="text-destructive">
            Could not load documents. The error details are in the notification.
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              void (sessionQuery.data
                ? documentsQuery.refetch()
                : sessionQuery.refetch())
            }
          >
            Retry
          </Button>
        </div>
      )}

      <section className="flex justify-end">
        <Popover.Root open={addPopoverOpen} onOpenChange={setAddPopoverOpen}>
          <Popover.Trigger
            render={
              <Button>
                <Upload className="size-4" />
                Add document
              </Button>
            }
          />
          <Popover.Portal>
            <Popover.Positioner side="bottom" align="end" sideOffset={8}>
              <Popover.Popup className="z-50 w-[calc(100vw-1.5rem)] max-w-md rounded-2xl border bg-popover p-4 text-popover-foreground shadow-lg outline-none sm:w-[min(24rem,calc(100vw-2rem))] sm:p-5">
                <div className="mb-4">
                  <h2 className="m-0 text-base font-semibold">
                    Add a document
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Upload a PDF or import one from a URL.
                  </p>
                </div>

                <div className="mb-4 grid grid-cols-2 rounded-xl bg-muted p-1">
                  <button
                    type="button"
                    aria-pressed={inputMode === "upload"}
                    onClick={() => {
                      setInputMode("upload");
                    }}
                    className={`flex h-9 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors ${inputMode === "upload" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    <Upload className="size-4" /> Upload
                  </button>
                  <button
                    type="button"
                    aria-pressed={inputMode === "url"}
                    onClick={() => {
                      setInputMode("url");
                    }}
                    className={`flex h-9 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors ${inputMode === "url" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    <Link2 className="size-4" /> URL
                  </button>
                </div>

                <form noValidate onSubmit={handleAddDocument}>
                  {inputMode === "upload" ? (
                    <div>
                      <label
                        className="mb-2 block text-sm font-medium"
                        htmlFor="document-pdf"
                      >
                        PDF file · maximum 10 MB
                      </label>
                      <input
                        id="document-pdf"
                        ref={fileInput}
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={(event) => {
                          setFile(event.currentTarget.files?.[0] ?? null);
                        }}
                        className="block min-h-16 w-full cursor-pointer rounded-xl border bg-background p-4 text-base file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium"
                      />
                      {file && (
                        <p className="mt-2 truncate text-xs text-muted-foreground">
                          {file.name} · {(file.size / (1024 * 1024)).toFixed(2)}{" "}
                          MB
                        </p>
                      )}
                    </div>
                  ) : (
                    <label className="block">
                      <span className="mb-2 block text-sm font-medium">
                        PDF URL
                      </span>
                      <input
                        type="url"
                        value={url}
                        onChange={(event) => setUrl(event.target.value)}
                        placeholder="https://example.com/document.pdf"
                        className="h-16 w-full rounded-xl border bg-background px-4 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
                      />
                    </label>
                  )}
                  <Button
                    type="submit"
                    className="mt-4 w-full"
                    disabled={
                      isBusy || (inputMode === "upload" ? !file : !url.trim())
                    }
                  >
                    {isBusy ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : inputMode === "upload" ? (
                      <Upload className="size-4" />
                    ) : (
                      <Link2 className="size-4" />
                    )}
                    {isBusy
                      ? uploadMutation.isPending
                        ? "Uploading…"
                        : "Fetching PDF…"
                      : inputMode === "upload"
                        ? "Upload and index"
                        : "Import and index"}
                  </Button>
                </form>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="m-0 text-lg font-semibold">Your documents</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {readyCount} ready · {documents.length} total
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void documentsQuery.refetch()}
            disabled={!sessionQuery.data || documentsQuery.isFetching}
          >
            {documentsQuery.isFetching && (
              <LoaderCircle className="size-4 animate-spin" />
            )}
            Refresh
          </Button>
        </div>

        {documents.length === 0 && !documentsQuery.isPending ? (
          <div className="px-5 py-12 text-center">
            <FileText className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-medium">No documents yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload a PDF or add a direct PDF link to build your knowledge
              base.
            </p>
          </div>
        ) : (
          <ul className="divide-y">
            {documents.map((document) => (
              <li
                key={document.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
                    {document.source_type === "url" ? (
                      <Link2 className="size-4" />
                    ) : (
                      <FileText className="size-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-medium">{document.title}</p>
                      <StatusBadge status={document.status} />
                    </div>
                    {document.source_url && (
                      <a
                        href={document.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 block max-w-xl truncate text-xs text-muted-foreground underline-offset-4 hover:underline"
                      >
                        {document.source_url}
                      </a>
                    )}
                    {document.status === "ready" && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {document.page_count} pages · {document.chunk_count}{" "}
                        passages
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${document.title}`}
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(document.id)}
                >
                  {deleteMutation.isPending &&
                  deleteMutation.variables === document.id ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-4" />
                  )}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border bg-card p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
            <Search className="size-5" />
          </div>
          <div>
            <h2 className="m-0 text-lg font-semibold">Test document search</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Search indexed passages for this chat session. Only ready
              documents are searchable.
            </p>
          </div>
        </div>
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => void handleSearch(event)}
        >
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={500}
            placeholder="Ask a question about your documents…"
            aria-label="Search documents"
            className="h-14 min-w-0 flex-1 rounded-xl border bg-background px-4 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          />
          <Button
            className="h-14"
            type="submit"
            disabled={
              !query.trim() || readyCount === 0 || searchMutation.isPending
            }
          >
            {searchMutation.isPending ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Search className="size-4" />
            )}
            Search
          </Button>
        </form>

        {searchResults && (
          <div className="mt-5 space-y-3">
            {searchResults.length === 0 ? (
              <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
                No relevant passages found. Try a different query.
              </p>
            ) : (
              searchResults.map((hit, index) => (
                <article
                  key={`${hit.document_id}-${hit.page}-${index}`}
                  className="rounded-xl border bg-background p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="m-0 text-sm font-semibold">
                      {hit.title} · page {hit.page}
                    </h3>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      Cosine score {hit.score.toFixed(3)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    {hit.content}
                  </p>
                </article>
              ))
            )}
          </div>
        )}
      </section>
    </main>
  );
}
