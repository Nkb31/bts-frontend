import AuthLayout, { PasswordFields } from "./AuthLayout";
import { useState } from "react";
import { Link } from "react-router-dom";
import { FiCheck, FiKey, FiMail } from "react-icons/fi";
import api from "../services/api";

export default function ForgotPassword() {
  const [done, setDone] = useState(false);
  const [sent, setSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const resetPassword = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!sent) {
      setLoading(true);
      try {
        await api.post("/api/auth/password-reset/request", { email });
        setSent(true);
      } catch (err) {
        setError(err.response?.data?.message || "Couldn’t request a code.");
      } finally { setLoading(false); }
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/api/auth/password-reset/confirm", { email, password, otp });
      setPassword(""); setConfirmPassword(""); setOtp(""); setSent(false);
      setDone(true);
      setNotice(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Could not reset your password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  function changeEmail() {
    setOtp("");
    setPassword("");
    setConfirmPassword("");
    setNotice("");
    setError("");
    setSent(false);
  }

  if (done) return (
    <AuthLayout title="Password updated" subtitle={notice} icon={FiCheck}>
      <Link className="btn-primary w-full" to="/login">Sign in</Link>
    </AuthLayout>
  );

  return (
    <AuthLayout title={sent ? "Set a new password" : "Reset password"}
      subtitle={sent ? <>If your account is verified, check <strong>{email}</strong> for a code. It expires in 10 minutes.</>
        : "Enter your account email to request a six-digit code."}
      icon={sent ? FiKey : FiMail} error={error}>
      <form onChange={() => setError("")} onSubmit={resetPassword} className="access-form" key={String(sent)}>
        {sent ? <>
          <div>
            <label htmlFor="reset-code">Email code</label>
            <input id="reset-code" required autoFocus inputMode="numeric" pattern="[0-9]{6}" maxLength={6}
              autoComplete="one-time-code" className="text-input w-full" placeholder="000000"
              value={otp} disabled={loading} onChange={e => setOtp(e.target.value)} />
            <button type="button" className="min-h-11 text-link text-body-sm" disabled={loading}
              onClick={changeEmail}>Change email or request another code</button>
          </div>
          <PasswordFields prefix="reset" password={password} setPassword={setPassword}
            confirmation={confirmPassword} setConfirmation={setConfirmPassword} disabled={loading} />
        </> : <div>
          <label htmlFor="reset-email">Email address</label>
          <input id="reset-email" name="email" type="email" autoComplete="email" value={email}
            onChange={event => setEmail(event.target.value)} placeholder="you@example.com"
            className="text-input w-full" required disabled={loading} />
        </div>}
        <button type="submit" className="btn-primary w-full" aria-busy={loading} disabled={loading}>
          {loading ? "Please wait…" : sent ? "Update password" : "Send code"}
        </button>
      </form>
      <Link className="auth-return" to="/login">Back to sign in</Link>
    </AuthLayout>
  );
}
