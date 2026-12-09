import { useEffect, useState } from "react";
import PetPageLayout from "../components/PetPageLayout";
import {
  deleteNotification,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  syncNotificationReminders,
} from "../services/notificationService";
import type { NotificationItem } from "../types/notification";
import "../App.css";

const categoryIcons: Record<NotificationItem["category"], string> = {
  "Vaccination Reminder": "✚",
  "Appointment Reminder": "▣",
  "AI Analysis Alert": "✦",
  "Urgency Alert": "!",
  General: "♢",
};

function Notifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  async function loadAll() {
    const res = await getNotifications();
    setNotifications(res.notifications);
  }

  useEffect(() => {
    void loadAll();
  }, []);

  const visible =
    filter === "unread" ? notifications.filter((notification) => !notification.read) : notifications;
  const unreadCount = notifications.filter((notification) => !notification.read).length;

  async function markRead(id: string) {
    await markNotificationRead(id);
    await loadAll();
  }

  async function remove(id: string) {
    await deleteNotification(id);
    await loadAll();
  }

  async function markAllRead() {
    await markAllNotificationsRead();
    await loadAll();
  }

  async function syncReminders() {
    await syncNotificationReminders();
    await loadAll();
  }

  return (
    <PetPageLayout>
      <section className="pet-page-heading notification-heading">
        <div>
          <p className="dashboard-eyebrow">YOUR CARE CENTER</p>
          <h1>Notifications</h1>
          <p>Stay up to date with appointment confirmations, vaccine reminders, and AI alerts.</p>
        </div>
        <div className="notification-count">
          <strong>{unreadCount}</strong>
          <span>unread</span>
        </div>
      </section>
      <section className="notification-toolbar">
        <div className="notification-tabs">
          <button
            className={filter === "all" ? "active" : ""}
            onClick={() => setFilter("all")}
          >
            All <span>{notifications.length}</span>
          </button>
          <button
            className={filter === "unread" ? "active" : ""}
            onClick={() => setFilter("unread")}
          >
            Unread <span>{unreadCount}</span>
          </button>
        </div>
        <div className="hero-action-group">
          <button type="button" className="outline-button" onClick={() => void syncReminders()}>
            ↻ Sync Reminders
          </button>
          {unreadCount > 0 && (
            <button type="button" className="quiet-button" onClick={() => void markAllRead()}>
              ✓ Mark all as read
            </button>
          )}
        </div>
      </section>
      {visible.length ? (
        <section className="notification-list">
          {visible.map((notification) => (
            <article
              className={`notification-card ${notification.read ? "is-read" : "is-unread"}`}
              key={notification.id}
            >
              <div
                className={`notification-card-icon category-${notification.category
                  .toLowerCase()
                  .replaceAll(" ", "-")}`}
              >
                {categoryIcons[notification.category] ?? "♢"}
              </div>
              <div className="notification-card-content">
                <div className="notification-card-heading">
                  <div>
                    <span className="notification-category">{notification.category}</span>
                    <h2>{notification.title}</h2>
                  </div>
                  {!notification.read && <span className="unread-pill">Unread</span>}
                </div>
                <p>{notification.message}</p>
                <div className="notification-card-footer">
                  <time>{notification.timestamp}</time>
                  {notification.petName && <span>🐾 {notification.petName}</span>}
                  <div className="notification-actions">
                    {!notification.read && (
                      <button type="button" onClick={() => void markRead(notification.id)}>
                        Mark as read
                      </button>
                    )}
                    <button
                      type="button"
                      className="delete-notification"
                      onClick={() => void remove(notification.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <div className="empty-pet-state notification-empty">
          <span>♢</span>
          <h1>{filter === "unread" ? "All caught up" : "No notifications"}</h1>
          <p>
            {filter === "unread"
              ? "You have no unread pet-care updates."
              : "New reminders and care updates will appear here."}
          </p>
          {filter === "unread" && (
            <button type="button" className="green-button" onClick={() => setFilter("all")}>
              View All Notifications
            </button>
          )}
        </div>
      )}
    </PetPageLayout>
  );
}

export default Notifications;
