import { api } from "@/lib/api";

export type DocumentRecord = {
  id: string;
  title: string;
  source_type: "upload" | "url";
  source_url: string | null;
  status: "processing" | "ready" | "failed";
  error: string | null;
  page_count: number;
  chunk_count: number;
  created_at: string;
};

export type DocumentSearchHit = {
  document_id: string;
  title: string;
  page: number;
  content: string;
  score: number;
};

export async function listDocuments(): Promise<DocumentRecord[]> {
  const response = await api.get<DocumentRecord[]>("/documents");
  return response.data;
}

export async function uploadDocument(file: File): Promise<DocumentRecord> {
  const form = new FormData();
  form.append("file", file);
  const response = await api.post<DocumentRecord>("/documents/upload", form, {
    timeout: 60_000,
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function ingestDocumentUrl(url: string): Promise<DocumentRecord> {
  const response = await api.post<DocumentRecord>("/documents/url", { url }, {
    timeout: 45_000,
  });
  return response.data;
}

export async function deleteDocument(documentId: string): Promise<void> {
  await api.delete(`/documents/${documentId}`);
}

export async function searchDocuments(
  query: string,
  k = 5,
): Promise<DocumentSearchHit[]> {
  const response = await api.post<DocumentSearchHit[]>("/documents/search", {
    query,
    k,
  });
  return response.data;
}
