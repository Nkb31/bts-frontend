import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../services/api";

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

  return <main id="main-content" className="mx-auto max-w-md p-6 space-y-5 text-ink">
    <h1 className="text-heading-lg font-medium">Verify your email</h1>
    <p role="status">{message || (token ? "Confirm your email address to finish registration." : "Open the link in your registration email.")}</p>
    {token && !done && <button className="btn-primary" disabled={busy} onClick={verify}>{busy ? "Verifying…" : "Verify email"}</button>}
    <Link className="block text-link underline" to="/login">Sign in</Link>
  </main>;
}
