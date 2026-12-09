import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getHomePathForRole, useAuth } from "../context/AuthContext";
import "../App.css";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submitCredentials(targetEmail: string, targetPassword: string) {
    setError("");
    setSubmitting(true);
    try {
      const user = await login(targetEmail, targetPassword);
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to login");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitCredentials(email, password);
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          🐾 PawHealth <span>AI</span>
        </div>

        <h1>Welcome Back</h1>
        <p className="auth-subtitle">Login to manage your veterinary care workspace</p>

        <form onSubmit={handleSubmit}>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label>Password</label>
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? "Hide password" : "Show password"}
          </button>

          <div className="forgot">
            <Link to="/forgot-password">Forgot Password?</Link>
          </div>

          <button type="submit" className="auth-btn" disabled={submitting}>
            {submitting ? "Signing in..." : "Login"}
          </button>

          {error && <p className="form-error">{error}</p>}
        </form>

        <div className="demo-accounts-box">
          <p className="demo-accounts-title">Quick Demo Sign-In</p>
          <div className="demo-account-pills">
            <button
              type="button"
              className="quiet-button"
              onClick={() => void submitCredentials("alex@pawhealth.ai", "Owner@12345")}
            >
              🐾 Pet Owner
            </button>
            <button
              type="button"
              className="quiet-button"
              onClick={() => void submitCredentials("maya.patel@pawhealth.ai", "Doctor@12345")}
            >
              🩺 Doctor
            </button>
            <button
              type="button"
              className="quiet-button"
              onClick={() => void submitCredentials("admin@pawhealth.ai", "Admin@12345")}
            >
              🛡 Admin
            </button>
          </div>
        </div>

        <p className="auth-bottom">
          Don't have an account? <Link to="/signup">Create Account</Link>
        </p>

        <Link to="/" className="back-home">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}

export default Login;
