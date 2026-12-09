import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getHomePathForRole, useAuth } from "../context/AuthContext";
import "../App.css";

function Signup() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [role, setRole] = useState<"pet_owner" | "doctor">("pet_owner");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirmation = String(form.get("confirmPassword") ?? "");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: String(form.get("name") ?? "").trim(),
        email: String(form.get("email") ?? "").trim(),
        password,
        phone: String(form.get("phone") ?? "").trim(),
        role,
        clinicName: role === "doctor" ? String(form.get("clinicName") ?? "").trim() : undefined,
        specialization:
          role === "doctor" ? String(form.get("specialization") ?? "").trim() : undefined,
        licenseNumber:
          role === "doctor" ? String(form.get("licenseNumber") ?? "").trim() : undefined,
        address: role === "doctor" ? String(form.get("address") ?? "").trim() : undefined,
      });
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          🐾 PawHealth <span>AI</span>
        </div>

        <h1>Create Account</h1>
        <p className="auth-subtitle">Register as a Pet Owner or Veterinary Doctor</p>

        <div className="role-switch-tabs" role="tablist" aria-label="Account role">
          <button
            type="button"
            className={role === "pet_owner" ? "active" : ""}
            onClick={() => setRole("pet_owner")}
          >
            🐾 Pet Owner
          </button>
          <button
            type="button"
            className={role === "doctor" ? "active" : ""}
            onClick={() => setRole("doctor")}
          >
            🩺 Doctor / Vet
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <input type="text" name="name" placeholder="Enter your full name" required />

          <label>Email Address</label>
          <input type="email" name="email" placeholder="Enter your email" required />

          <label>Phone Number</label>
          <input type="tel" name="phone" placeholder="(503) 555-0199" />

          {role === "doctor" && (
            <>
              <label>Clinic / Hospital Name</label>
              <input
                type="text"
                name="clinicName"
                placeholder="e.g. Oakridge Veterinary Clinic"
                required
              />

              <label>Specialization</label>
              <input
                type="text"
                name="specialization"
                placeholder="e.g. Dermatology & Preventative Care"
                required
              />

              <label>Veterinary License Number</label>
              <input type="text" name="licenseNumber" placeholder="e.g. VET-OR-7712" required />

              <label>Clinic Address</label>
              <input type="text" name="address" placeholder="Street, City, State" required />
            </>
          )}

          <label>Password</label>
          <input type="password" name="password" placeholder="Create password (6+ chars)" required />

          <label>Confirm Password</label>
          <input
            type="password"
            name="confirmPassword"
            placeholder="Confirm password"
            required
          />

          <button type="submit" className="auth-btn" disabled={submitting}>
            {submitting ? "Creating account..." : "Create Account"}
          </button>

          {error && <p className="form-error">{error}</p>}
        </form>

        <p className="auth-bottom">
          Already have an account? <Link to="/login">Login</Link>
        </p>

        <Link to="/" className="back-home">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}

export default Signup;
