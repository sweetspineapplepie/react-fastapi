import axios from "axios";
import { api } from "@/lib/api";

export type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

export type ChatSession = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: ChatMessage[];
};

export type ChatSessionSummary = Omit<ChatSession, "messages"> & {
  is_active: boolean;
};

export type CreatedChatSession = Omit<ChatSession, "messages">;

type ChatTurn = {
  session_id: string;
  user_message: ChatMessage;
  assistant_message: ChatMessage;
};

export async function getOrStartChatSession(): Promise<ChatSession> {
  try {
    const response = await api.get<ChatSession>("/chat/me");
    return response.data;
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      throw error;
    }
    const sessions = await listChatSessions();
    if (sessions.length > 0) {
      const session = sessions.find((item) => item.is_active) ?? sessions[0];
      await api.post(`/chat/sessions/${session.id}/activate`);
    } else {
      await createChatSession();
    }
    const response = await api.get<ChatSession>("/chat/me");
    return response.data;
  }
}

export async function listChatSessions(): Promise<ChatSessionSummary[]> {
  const response = await api.get<ChatSessionSummary[]>("/chat/sessions");
  return response.data;
}

export async function createChatSession(): Promise<CreatedChatSession> {
  const response = await api.post<CreatedChatSession>("/chat/sessions", {
    title: "New chat",
  });
  return response.data;
}

export async function activateChatSession(
  sessionId: string,
): Promise<ChatSession> {
  await api.post(`/chat/sessions/${sessionId}/activate`);
  const response = await api.get<ChatSession>("/chat/me");
  return response.data;
}

export async function deleteChatSession(sessionId: string): Promise<void> {
  await api.delete(`/chat/sessions/${sessionId}`);
}

export async function sendChatMessage(content: string): Promise<ChatTurn> {
  const response = await api.post<ChatTurn>(
    "/chat/messages",
    { content },
    { timeout: 120_000 },
  );
  return response.data;
}

export async function startNewChat(): Promise<ChatSession> {
  const created = await createChatSession();
  return {
    ...created,
    messages: [],
  };
}
