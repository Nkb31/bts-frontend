import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../services/api";
import Brand from "../components/Brand";
import ThemeToggle from "../components/ThemeToggle";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function verify() {
    setBusy(true);
    try {
      const { data } = await api.get("/api/auth/verify-email", { params: { token } });
      setMessage(data.message);
      setDone(true);
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not verify your email. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main id="main-content" tabIndex={-1} className="auth-shell min-h-screen grid place-items-center p-4 text-ink">
    <section className="feature-card-elevated w-full max-w-md space-y-5">
    <div className="flex items-center justify-between"><Link to="/"><Brand /></Link><ThemeToggle /></div>
    <h1 className="text-3xl font-semibold tracking-tight">{done ? "Email verified" : "Verify your email"}</h1>
    <p role="status">{message || (token ? "Confirm your email address to finish registration." : "Open the link in your registration email.")}</p>
    {token && !done && <button className="btn-primary" disabled={busy} onClick={verify}>{busy ? "Verifying…" : "Verify email"}</button>}
    <Link className={done ? "btn-primary inline-flex" : "block text-link underline"} to="/login">Sign in</Link>
    </section>
  </main>;
}
