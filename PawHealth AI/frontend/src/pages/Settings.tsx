import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";
import type { AuthUser, NotificationPreferences } from "../types/auth";
import "../App.css";

function Settings() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuth();
  const [draft, setDraft] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    avatar: user?.avatar ?? "🐾",
  });
  const [editingProfile, setEditingProfile] = useState(false);
  const [preferences, setPreferences] = useState<NotificationPreferences>(
    user?.notificationPreferences ?? {
      vaccinations: true,
      appointments: true,
      aiAlerts: true,
      urgency: true,
    },
  );
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  useEffect(() => {
    if (user) {
      setDraft({
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
      });
      if (user.notificationPreferences) {
        setPreferences(user.notificationPreferences);
      }
    }
  }, [user]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const res = await apiRequest<{ user: AuthUser }>("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify(draft),
    });
    setUser(res.user);
    setEditingProfile(false);
    setSavedMessage("Profile changes saved");
    window.setTimeout(() => setSavedMessage(""), 2500);
  }

  async function savePreferences() {
    const res = await apiRequest<{ user: AuthUser }>("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify({ notificationPreferences: preferences }),
    });
    setUser(res.user);
    setSavedMessage("Notification preferences saved");
    window.setTimeout(() => setSavedMessage(""), 2500);
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passwords.next.length < 6) {
      setPasswordMessage("New password must be at least 6 characters.");
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordMessage("New passwords do not match.");
      return;
    }
    try {
      const res = await apiRequest<{ message: string }>("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: passwords.current,
          newPassword: passwords.next,
        }),
      });
      setPasswords({ current: "", next: "", confirm: "" });
      setPasswordMessage(res.message);
    } catch (err) {
      setPasswordMessage(err instanceof Error ? err.message : "Failed to change password.");
    }
  }

  function handleLogout() {
    if (!window.confirm("Are you sure you want to log out?")) return;
    logout();
    navigate("/login");
  }

  function togglePreference(key: keyof NotificationPreferences) {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
  }

  return (
    <PetPageLayout>
      <section className="pet-page-heading settings-heading">
        <div>
          <p className="dashboard-eyebrow">PERSONAL WORKSPACE</p>
          <h1>Settings</h1>
          <p>Manage your profile, notification preferences, and account security.</p>
        </div>
        {savedMessage && <span className="settings-toast">✓ {savedMessage}</span>}
      </section>
      <div className="settings-layout">
        <div className="settings-main">
          <section className="settings-card">
            <div className="settings-card-heading">
              <div>
                <p className="section-kicker">PROFILE SETTINGS</p>
                <h2>Your profile</h2>
              </div>
              <button
                type="button"
                className="quiet-button"
                onClick={() => setEditingProfile((current) => !current)}
              >
                {editingProfile ? "Cancel Editing" : "Edit Profile"}
              </button>
            </div>
            <form className="settings-profile-form" onSubmit={(e) => void saveProfile(e)}>
              <div className="settings-avatar-row">
                <div className="settings-avatar">{draft.avatar}</div>
                <div>
                  <strong>Profile photo</strong>
                  <p>Choose an avatar for your PawHealth AI account.</p>
                  <div className="avatar-options">
                    {["AM", "🐾", "🩺", "🛡", "🌿"].map((avatar) => (
                      <button
                        type="button"
                        className={draft.avatar === avatar ? "selected" : ""}
                        key={avatar}
                        disabled={!editingProfile}
                        onClick={() => setDraft({ ...draft, avatar })}
                      >
                        {avatar}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="settings-field-grid">
                <label>
                  Name
                  <input
                    aria-label="Profile name"
                    disabled={!editingProfile}
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  />
                </label>
                <label>
                  Email
                  <input
                    aria-label="Profile email"
                    type="email"
                    disabled={!editingProfile}
                    value={draft.email}
                    onChange={(event) => setDraft({ ...draft, email: event.target.value })}
                  />
                </label>
                <label>
                  Phone
                  <input
                    aria-label="Profile phone"
                    disabled={!editingProfile}
                    value={draft.phone}
                    onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
                  />
                </label>
              </div>
              {editingProfile && (
                <button type="submit" className="green-button settings-save-button">
                  Save Changes
                </button>
              )}
            </form>
          </section>

          <section className="settings-card">
            <div className="settings-card-heading">
              <div>
                <p className="section-kicker">ACCOUNT & SECURITY</p>
                <h2>Change Password</h2>
              </div>
            </div>
            <form className="settings-password-form" onSubmit={(e) => void changePassword(e)}>
              <label>
                Current Password
                <input
                  aria-label="Current Password"
                  type={showPasswords ? "text" : "password"}
                  required
                  value={passwords.current}
                  onChange={(event) => setPasswords({ ...passwords, current: event.target.value })}
                />
              </label>
              <label>
                New Password
                <input
                  aria-label="New Password"
                  type={showPasswords ? "text" : "password"}
                  required
                  value={passwords.next}
                  onChange={(event) => setPasswords({ ...passwords, next: event.target.value })}
                />
              </label>
              <label>
                Confirm New Password
                <input
                  aria-label="Confirm New Password"
                  type={showPasswords ? "text" : "password"}
                  required
                  value={passwords.confirm}
                  onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })}
                />
              </label>
              <button
                type="button"
                className="password-toggle settings-password-toggle"
                onClick={() => setShowPasswords((current) => !current)}
              >
                {showPasswords ? "Hide passwords" : "Show passwords"}
              </button>
              <button type="submit" className="green-button settings-save-button">
                Change Password
              </button>
              {passwordMessage && (
                <p
                  className={
                    passwordMessage.toLowerCase().includes("updated")
                      ? "settings-success"
                      : "settings-error"
                  }
                >
                  {passwordMessage}
                </p>
              )}
            </form>
          </section>

          <section className="settings-card">
            <div className="settings-card-heading">
              <div>
                <p className="section-kicker">NOTIFICATION PREFERENCES</p>
                <h2>Choose what reaches you</h2>
              </div>
              <button
                type="button"
                className="quiet-button"
                onClick={() => void savePreferences()}
              >
                Save Preferences
              </button>
            </div>
            <div className="preference-list">
              {(
                [
                  ["vaccinations", "Vaccination reminders", "Know when a vaccine is due"],
                  ["appointments", "Appointment reminders", "Get ready for upcoming visits"],
                  ["aiAlerts", "AI analysis notifications", "Know when a result is ready"],
                  ["urgency", "Urgency alerts", "Keep important screening updates visible"],
                ] as [keyof NotificationPreferences, string, string][]
              ).map(([key, title, description]) => (
                <label className="preference-row" key={key}>
                  <span>
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences[key]}
                    className={`toggle-switch ${preferences[key] ? "on" : ""}`}
                    onClick={() => togglePreference(key)}
                  >
                    <i />
                  </button>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="settings-side">
          <section className="settings-card privacy-card">
            <div className="settings-side-icon">⌁</div>
            <p className="section-kicker">SECURITY</p>
            <h2>Role & Session</h2>
            <p>
              Signed in as <strong>{user?.email}</strong> ({user?.role}). Your session is protected
              with JWT authentication and role-based access control.
            </p>
          </section>
          <section className="settings-card account-card">
            <p className="section-kicker">ACCOUNT</p>
            <h2>Sign out of PawHealth AI</h2>
            <p>You'll return to the login screen.</p>
            <button type="button" className="logout-settings-button" onClick={handleLogout}>
              Log out
            </button>
          </section>
        </aside>
      </div>
    </PetPageLayout>
  );
}

export default Settings;
