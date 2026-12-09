import { apiRequest } from "./api";
import type { NotificationItem } from "../types/notification";

export async function getNotifications(): Promise<{
  notifications: NotificationItem[];
  unreadCount: number;
}> {
  return apiRequest<{ notifications: NotificationItem[]; unreadCount: number }>("/api/notifications");
}

export async function getUnreadNotificationCount(): Promise<number> {
  try {
    const data = await getNotifications();
    return data.unreadCount;
  } catch {
    return 0;
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiRequest(`/api/notifications/${id}/read`, { method: "PATCH" });
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiRequest("/api/notifications/read-all", { method: "POST" });
}

export async function deleteNotification(id: string): Promise<void> {
  await apiRequest(`/api/notifications/${id}`, { method: "DELETE" });
}

export async function syncNotificationReminders(): Promise<number> {
  const data = await apiRequest<{ createdReminders: number }>("/api/notifications/sync-reminders", {
    method: "POST",
  });
  return data.createdReminders;
}
