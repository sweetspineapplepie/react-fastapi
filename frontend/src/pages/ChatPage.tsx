import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LoaderCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  activateChatSession,
  createChatSession,
  deleteChatSession,
  getOrStartChatSession,
  listChatSessions,
  sendChatMessage,
  type ChatSession,
} from "@/api/chat";
import { Button } from "@/components/ui/button";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { showErrorToast } from "@/lib/error-toast";

const sessionQueryKey = ["chat-session"] as const;
const sessionsQueryKey = ["chat-sessions"] as const;

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mb-2 mt-4 text-lg font-semibold text-foreground">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-2 mt-4 text-base font-semibold text-foreground">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-1 mt-3 text-sm font-semibold text-foreground">
      {children}
    </h3>
  ),
  p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
  ul: ({ children }) => (
    <ul className="mb-3 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-3 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-3 border-l-2 border-primary/40 pl-3 text-muted-foreground">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-primary underline underline-offset-4"
    >
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div className="my-3 max-w-full overflow-x-auto rounded-lg border">
      <table className="w-full border-collapse text-left text-xs sm:text-sm">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-background">{children}</thead>,
  th: ({ children }) => (
    <th className="border-b px-3 py-2 font-semibold text-foreground">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-t px-3 py-2 align-top">{children}</td>
  ),
  hr: () => <hr className="my-4 border-border" />,
  code: ({ children }) => (
    <code className="rounded bg-background px-1.5 py-0.5 font-mono text-[0.9em]">
      {children}
    </code>
  ),
};

function formatAssistantMarkdown(content: string): string {
  return content
    .replace(/\\([*_`#[\]{}|])/g, "$1")
    .replace(/\\?<br\s*\/?>/gi, " · ")
    .replace(
      /【(\d+)†results\.\d+\.content】/g,
      (_match, index: string) => `[Source ${Number(index) + 1}]`,
    );
}

function AssistantMessage({
  content,
  messageId,
  animate,
  onComplete,
}: {
  content: string;
  messageId: number;
  animate: boolean;
  onComplete: (messageId: number) => void;
}) {
  const characters = Array.from(content);
  const [visibleLength, setVisibleLength] = useState(() =>
    animate ? 0 : characters.length,
  );

  useEffect(() => {
    if (!animate) return;
    if (characters.length === 0) {
      onComplete(messageId);
      return;
    }

    let length = 0;
    const timer = window.setInterval(() => {
      length = Math.min(length + 8, characters.length);
      setVisibleLength(length);
      if (length === characters.length) {
        window.clearInterval(timer);
        onComplete(messageId);
      }
    }, 18);

    return () => window.clearInterval(timer);
  }, [animate, content, messageId, onComplete]);

  const visibleContent = formatAssistantMarkdown(
    characters.slice(0, visibleLength).join(""),
  );

  return (
    <div className="text-sm leading-6 text-foreground [&>*:last-child]:mb-0">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={markdownComponents}
      >
        {visibleContent}
      </ReactMarkdown>
      {animate && visibleLength < characters.length && (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-primary align-middle"
        />
      )}
    </div>
  );
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function ChatPage() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [pendingContent, setPendingContent] = useState<string | null>(null);
  const [typingMessageId, setTypingMessageId] = useState<number | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isStartingNew, setIsStartingNew] = useState(false);
  const [switchingSessionId, setSwitchingSessionId] = useState<string | null>(
    null,
  );
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(
    null,
  );
  const {
    data: session,
    isPending,
    error: loadError,
    refetch,
  } = useQuery({
    queryKey: sessionQueryKey,
    queryFn: getOrStartChatSession,
  });
  const sessionsQuery = useQuery({
    queryKey: sessionsQueryKey,
    queryFn: listChatSessions,
    enabled: Boolean(session),
  });

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || isSending || !session) return;

    setDraft("");
    setPendingContent(content);
    setIsSending(true);

    try {
      const turn = await sendChatMessage(content);
      setTypingMessageId(turn.assistant_message.id);
      queryClient.setQueryData<ChatSession>(sessionQueryKey, (current) => {
        if (!current) return current;
        return {
          ...current,
          title:
            current.title === "New chat"
              ? content.slice(0, 120)
              : current.title,
          updated_at: turn.assistant_message.created_at,
          messages: [
            ...current.messages,
            turn.user_message,
            turn.assistant_message,
          ],
        };
      });
      await queryClient.invalidateQueries({ queryKey: sessionsQueryKey });
      setPendingContent(null);
    } catch (error) {
      setDraft(content);
      setPendingContent(null);
      showErrorToast(error);
    } finally {
      setIsSending(false);
    }
  }

  async function handleNewChat() {
    if (busy) return;
    setIsStartingNew(true);
    try {
      const created = await createChatSession();
      queryClient.setQueryData<ChatSession>(sessionQueryKey, {
        ...created,
        messages: [],
      });
      await queryClient.invalidateQueries({ queryKey: sessionsQueryKey });
      setDraft("");
      setPendingContent(null);
    } catch (error) {
      showErrorToast(error);
    } finally {
      setIsStartingNew(false);
    }
  }

  async function handleSwitchSession(sessionId: string) {
    if (busy || sessionId === session?.id) return;
    setSwitchingSessionId(sessionId);
    try {
      const activeSession = await activateChatSession(sessionId);
      queryClient.setQueryData(sessionQueryKey, activeSession);
      await queryClient.invalidateQueries({ queryKey: sessionsQueryKey });
      setDraft("");
      setPendingContent(null);
    } catch (error) {
      showErrorToast(error);
    } finally {
      setSwitchingSessionId(null);
    }
  }

  async function handleDeleteSession(sessionId: string) {
    if (busy || !window.confirm("Delete this chat session and its messages?"))
      return;
    setDeletingSessionId(sessionId);
    try {
      await deleteChatSession(sessionId);
      if (sessionId === session?.id) {
        const nextSession = await getOrStartChatSession();
        queryClient.setQueryData<ChatSession>(sessionQueryKey, nextSession);
        setDraft("");
        setPendingContent(null);
      }
      await queryClient.invalidateQueries({ queryKey: sessionsQueryKey });
    } catch (error) {
      showErrorToast(error);
    } finally {
      setDeletingSessionId(null);
    }
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  const handleTypingComplete = useCallback((messageId: number) => {
    setTypingMessageId((current) => (current === messageId ? null : current));
  }, []);

  const messages = session?.messages ?? [];
  const canCreateNewChat = messages.length > 0;
  const busy =
    isSending ||
    isStartingNew ||
    switchingSessionId !== null ||
    deletingSessionId !== null ||
    typingMessageId !== null;
  const chatSessions = sessionsQuery.data ?? [];

  const sessionButton = (
    item: (typeof chatSessions)[number],
    compact = false,
  ) => {
    const active = item.id === session?.id;
    return (
      <div
        key={item.id}
        className={`${compact ? "min-w-40 flex-none" : "w-full"} group flex items-center gap-1 rounded-xl ${active ? "bg-muted" : "hover:bg-muted/60"}`}
      >
        <button
          type="button"
          onClick={() => void handleSwitchSession(item.id)}
          disabled={busy}
          className={`min-w-0 flex-1 rounded-xl px-3 py-2.5 text-left transition-colors disabled:opacity-60 ${active ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          <span className="flex min-w-0 items-center gap-2">
            {switchingSessionId === item.id ? (
              <LoaderCircle className="size-3.5 shrink-0 animate-spin" />
            ) : (
              <span
                className={`size-2 shrink-0 rounded-full ${active ? "bg-primary" : "bg-muted-foreground/40"}`}
              />
            )}
            <span className="truncate text-sm">{item.title}</span>
          </span>
          <span className="mt-1 block pl-4 text-[11px] text-muted-foreground">
            {new Intl.DateTimeFormat(undefined, {
              month: "short",
              day: "numeric",
            }).format(new Date(item.updated_at))}
          </span>
        </button>
        {chatSessions.length > 1 && (
          <button
            type="button"
            aria-label={`Delete ${item.title}`}
            title="Delete session"
            disabled={busy}
            onClick={() => void handleDeleteSession(item.id)}
            className="mr-2 grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground opacity-70 transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-40 md:opacity-0 md:group-hover:opacity-100"
          >
            {deletingSessionId === item.id ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Trash2 className="size-4" />
            )}
          </button>
        )}
      </div>
    );
  };

  return (
    <main className="mx-auto flex h-[calc(100svh-3.5rem)] min-h-[36rem] w-full max-w-6xl gap-4 px-3 py-4 text-left sm:px-6">
      <aside className="hidden w-64 shrink-0 flex-col rounded-2xl border bg-card p-3 md:flex">
        <Button
          className="w-full justify-start gap-2"
          onClick={handleNewChat}
          disabled={busy || !canCreateNewChat}
        >
          {isStartingNew ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          New chat
        </Button>

        <div className="mt-6 flex items-center justify-between px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          <span>Chat history</span>
          <span>{chatSessions.length}</span>
        </div>
        <div className="mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto">
          {sessionsQuery.isPending ? (
            <p className="px-2 py-3 text-xs text-muted-foreground">
              Loading sessions…
            </p>
          ) : chatSessions.length ? (
            chatSessions.map((item) => sessionButton(item))
          ) : (
            <p className="px-2 py-3 text-xs text-muted-foreground">
              No saved chats
            </p>
          )}
        </div>

        <div className="mt-auto rounded-xl border border-dashed p-3 text-xs leading-relaxed text-muted-foreground">
          Your conversation is saved to this session automatically.
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
        <header className="flex h-16 shrink-0 items-center justify-between border-b px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </div>
            <div>
              <h1 className="m-0 text-base font-semibold leading-tight">
                Lilith AI
              </h1>
              <p className="text-xs text-muted-foreground">
                {session ? "Session ready" : "Personal assistant"}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="md:hidden"
            onClick={handleNewChat}
            disabled={busy || !canCreateNewChat}
          >
            <Plus className="size-4" />
            New chat
          </Button>
        </header>

        <div className="flex gap-2 overflow-x-auto border-b px-3 py-2 md:hidden">
          {chatSessions.map((item) => sessionButton(item, true))}
        </div>

        <MessageScrollerProvider autoScroll defaultScrollPosition="end">
          <MessageScroller className="min-h-0 flex-1">
            <MessageScrollerViewport
              aria-label="Chat messages"
              className="px-4 py-6 sm:px-8"
            >
              <MessageScrollerContent className="mx-auto w-full max-w-3xl justify-end gap-5">
                {isPending ? (
                  <MessageScrollerItem className="grid min-h-64 place-items-center">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <LoaderCircle className="size-4 animate-spin" />
                      Starting your chat…
                    </div>
                  </MessageScrollerItem>
                ) : loadError ? (
                  <MessageScrollerItem className="grid min-h-64 place-items-center">
                    <div className="max-w-sm text-center">
                      <p className="font-medium">Could not load this chat</p>
                      <Button className="mt-4" onClick={() => void refetch()}>
                        Try again
                      </Button>
                    </div>
                  </MessageScrollerItem>
                ) : messages.length === 0 && !pendingContent ? (
                  <MessageScrollerItem className="grid min-h-[55vh] place-items-center text-center">
                    <div className="max-w-md">
                      <h2 className="text-xl font-semibold">
                        What can I help with?
                      </h2>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Ask a question to start a conversation. Your messages
                        stay in this chat session.
                      </p>
                    </div>
                  </MessageScrollerItem>
                ) : (
                  messages.map((message, index) => {
                    const isUser = message.role === "user";
                    return (
                      <MessageScrollerItem
                        key={message.id}
                        messageId={String(message.id)}
                        scrollAnchor={
                          index === messages.length - 1 && !pendingContent
                        }
                        className={`flex w-full gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${isUser ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                        >
                          {isUser ? (
                            <p className="whitespace-pre-wrap text-sm leading-relaxed">
                              {message.content}
                            </p>
                          ) : (
                            <AssistantMessage
                              content={message.content}
                              messageId={message.id}
                              animate={message.id === typingMessageId}
                              onComplete={handleTypingComplete}
                            />
                          )}
                          <time
                            className={`mt-2 block text-[10px] ${isUser ? "text-primary-foreground/70" : "text-muted-foreground"}`}
                          >
                            {formatTime(message.created_at)}
                          </time>
                        </div>
                      </MessageScrollerItem>
                    );
                  })
                )}

                {pendingContent && (
                  <>
                    <MessageScrollerItem className="flex w-full justify-end">
                      <div className="max-w-[85%] rounded-2xl bg-primary px-4 py-3 text-primary-foreground sm:max-w-[75%]">
                        <p className="whitespace-pre-wrap text-sm leading-relaxed">
                          {pendingContent}
                        </p>
                      </div>
                    </MessageScrollerItem>
                    <MessageScrollerItem
                      scrollAnchor
                      className="flex w-full items-start"
                    >
                      <div className="flex items-center gap-2 rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
                        <LoaderCircle className="size-4 animate-spin" />
                        Thinking…
                      </div>
                    </MessageScrollerItem>
                  </>
                )}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton direction="end" />
          </MessageScroller>
        </MessageScrollerProvider>

        <div className="shrink-0 border-t bg-background/80 p-3 sm:p-5">
          <form
            className="mx-auto max-w-3xl"
            onSubmit={(event) => void handleSend(event)}
          >
            <div className="flex items-end gap-2 rounded-2xl border bg-card p-2 shadow-sm focus-within:ring-2 focus-within:ring-ring/40">
              <textarea
                aria-label="Message"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder="Message Lilith…"
                rows={1}
                maxLength={2000}
                disabled={!session || busy}
                className="max-h-40 min-h-10 flex-1 resize-y bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground disabled:opacity-50"
              />
              <Button
                type="submit"
                size="icon"
                aria-label="Send message"
                disabled={!draft.trim() || !session || busy}
                className="size-10 rounded-xl"
              >
                {isSending ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
              </Button>
            </div>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              Enter to send · Shift + Enter for a new line
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}
