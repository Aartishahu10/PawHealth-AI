import { apiRequest } from "./api";
import type { ChatMessage } from "../types/chat";

export async function getChatHistory(): Promise<ChatMessage[]> {
  const data = await apiRequest<{ messages: ChatMessage[] }>("/api/chat");
  return data.messages;
}

export async function sendChatMessage(message: string): Promise<{
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
}> {
  return apiRequest<{ userMessage: ChatMessage; assistantMessage: ChatMessage }>("/api/chat", {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

export async function clearChatHistory(): Promise<void> {
  await apiRequest<{ message: string }>("/api/chat", {
    method: "DELETE",
  });
}
