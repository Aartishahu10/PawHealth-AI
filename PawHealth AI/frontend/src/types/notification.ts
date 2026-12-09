export type NotificationCategory = "Vaccination Reminder" | "Appointment Reminder" | "AI Analysis Alert" | "Urgency Alert" | "General";

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  timestamp: string;
  petName?: string;
  read: boolean;
}