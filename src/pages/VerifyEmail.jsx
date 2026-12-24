import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FiCheck, FiMail } from "react-icons/fi";
import api from "../services/api";
import AuthLayout, { ResendVerification } from "../components/AuthLayout";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function verify() {
    setBusy(true);
    setError("");
    try {
      await api.get("/api/auth/verify-email", { params: { token } });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || "Could not verify your email. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={done ? "Email verified" : "Verify your email"} icon={done ? FiCheck : FiMail}
      subtitle={done ? "Your account is ready. Sign in to continue." : token && !error
        ? "Confirm your email address to finish registration." : "Enter your account email to request a new verification link."}
      error={error}>
      {token && !done && <button className={error ? "text-link mb-4 min-h-11" : "btn-primary w-full"} aria-busy={busy} disabled={busy} onClick={verify}>
        {busy ? "Verifying…" : error ? "Try this link again" : "Verify email"}
      </button>}
      {!done && (!token || error) && <ResendVerification />}
      <Link className={done ? "btn-primary w-full" : "auth-return"} to="/login">Sign in</Link>
    </AuthLayout>
  );
}
