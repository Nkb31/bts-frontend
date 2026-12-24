import { Link } from "react-router-dom";
import { FiArrowLeft, FiCheck, FiEye, FiEyeOff, FiLock } from "react-icons/fi";
import { useState } from "react";
import Brand from "./Brand";
import CardArt from "./CardArt";
import ThemeToggle from "./ThemeToggle";
import api from "../services/api";

export default function AuthLayout({ title, subtitle, children, error, icon: Icon }) {
  return (
    <div className="login auth-shell relative flex min-h-screen items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-5"><ThemeToggle /></div>
      <div className="grid w-full overflow-hidden border border-hairline bg-canvas-elevated lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <aside className="hidden relative overflow-hidden lg:flex flex-col justify-between p-10">
          <Link to="/" aria-label="BTS home"><Brand /></Link>
          <CardArt />
          <h2 className="relative font-medium">Move money<br />with clarity.</h2>
        </aside>
        <main id="main-content" tabIndex={-1} className="p-6 sm:p-9">
          <div className="auth-heading">
            <Link to="/" aria-label="BTS home" className="lg:hidden"><Brand /></Link>
            <Link to="/" className="text-link"><FiArrowLeft /> Back to home</Link>
          </div>
          <div className="auth-step" key={title}>
            {Icon && <Icon className="auth-symbol" aria-hidden="true" />}
            <h1 className="font-medium text-3xl sm:text-4xl">{title}</h1>
            <p className="mt-2 text-body">{subtitle}</p>
          </div>
          {error && <p role="alert" className="mb-5 rounded-xl border border-error px-4 py-3 text-body-sm text-error">{error}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}

export function PasswordFields({ prefix, password, setPassword, confirmation, setConfirmation, disabled }) {
  const [visible, setVisible] = useState(false);
  const mismatch = confirmation.length > 0 && confirmation !== password;
  return (
    <>
      <div>
        <label htmlFor={prefix + "-password"}>{prefix === "reset" ? "New password" : "Password"}</label>
        <div className="relative">
          <FiLock aria-hidden="true" className="field-icon" />
          <input id={prefix + "-password"} name="new-password" autoComplete="new-password"
            type={visible ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
            minLength={6} required disabled={disabled} placeholder="At least 6 characters"
            aria-describedby="length-hint" className="text-input w-full pl-10 pr-12" />
          <button type="button" className="password-toggle" disabled={disabled}
            aria-label={visible ? "Hide passwords" : "Show passwords"} onClick={() => setVisible(!visible)}>
            {visible ? <FiEyeOff /> : <FiEye />}
          </button>
        </div>
      </div>
      <div>
        <label htmlFor={prefix + "-confirm-password"}>Confirm password</label>
        <div className="relative">
          <FiLock aria-hidden="true" className="field-icon" />
          <input id={prefix + "-confirm-password"} name="confirm-password" autoComplete="new-password"
            type={visible ? "text" : "password"} value={confirmation} onChange={e => setConfirmation(e.target.value)}
            required disabled={disabled} placeholder="Re-enter your password" aria-invalid={mismatch}
            aria-describedby="match-hint" className="text-input w-full pl-10" />
        </div>
        <div className="password-hints" aria-live="polite">
          <span id="length-hint" data-met={password.length >= 6}>{password.length >= 6 && <FiCheck />}6+ characters</span>
          <span id="match-hint" data-met={Boolean(confirmation) && !mismatch}>
            {mismatch ? "Passwords differ" : confirmation ? <><FiCheck />Passwords match</> : "Confirm to match"}
          </span>
        </div>
      </div>
    </>
  );
}

export function ResendVerification({ address }) {
  const [email, setEmail] = useState(address || "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function resend(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const { data } = await api.post("/api/auth/resend-verification", { email });
      setMessage(data.message);
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not send a new link. Please try again.");
    } finally { setBusy(false); }
  }
  return (
    <form className="access-form" onSubmit={resend}>
      {!address && <div>
        <label htmlFor="verification-email">Email address</label>
        <input id="verification-email" type="email" autoComplete="email" value={email} disabled={busy}
          onChange={event => setEmail(event.target.value)} required className="text-input w-full" />
      </div>}
      <button className="btn-primary w-full" aria-busy={busy} disabled={busy}>{busy ? "Sending…" : "Resend verification link"}</button>
      {message && <p role="status" className="text-body-sm text-body">{message}</p>}
    </form>
  );
}
