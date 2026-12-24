import AuthLayout from "./AuthLayout";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiArrowRight, FiShield, FiMail, FiLock, FiEye, FiEyeOff, FiKey } from "react-icons/fi";
import api from "../services/api";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challenge, setChallenge] = useState("");
  const [otp, setOtp] = useState("");
  const [unverified, setUnverified] = useState(false);
  const [requiresOtp, setRequiresOtp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const changeAccount = () => {
    setRequiresOtp(false);
    setChallenge("");
    setOtp("");
    setEmail("");
    setError("");
    setNotice("");
  };
  const handleSubmit = async (event) => {
    event.preventDefault(); setError(""); setNotice(""); setLoading(true);
    setUnverified(false);
    try {
      const res = await api.post("/api/auth/login", { email, password });
      if (res.data.requiresOtp) {
        setChallenge(res.data.challenge || "");
        setPassword("");
        setShowPassword(false);
        setRequiresOtp(true);
        setNotice(res.data.message || "Enter the login code sent to your email.");
        return;
      }
      if (!res.data.token) throw new Error("Login did not return an authentication token.");
      try { sessionStorage.removeItem("bts.readPayments"); } catch { /* Storage unavailable. */ }
      localStorage.setItem("token", res.data.token); navigate("/dashboard");
    }
    catch (err) { setUnverified(err.response?.status === 403); setError(err.response?.data?.message || "Login failed. Please try again."); }
    finally { setLoading(false); }
  };
  const verifyOtp = async (event) => {
    event.preventDefault(); setError(""); setNotice(""); setLoading(true);
    try {
      const res = await api.post("/api/auth/login/verify-otp", { email, otp, challenge });
      if (!res.data.token) throw new Error("Login did not return an authentication token.");
      try { sessionStorage.removeItem("bts.readPayments"); } catch { /* Storage unavailable. */ }
      localStorage.setItem("token", res.data.token); navigate("/dashboard");
    } catch (err) { setError(err.response?.data?.message || err.message || "Could not verify the login code."); }
    finally { setLoading(false); }
  };
  return (
    <AuthLayout title={requiresOtp ? "Verify your sign-in" : "Welcome back"}
      subtitle={requiresOtp ? email : "Sign in to manage your simulated accounts and transfers."} error={error}>
          {unverified && !requiresOtp && <Link className="text-link inline-block mb-5" to="/verify-email">Request a new verification link</Link>}
          {notice && <div role="status" aria-live="polite" className="mb-6 rounded-sm border border-cyan bg-cyan-soft px-4 py-3 font-geist text-body-sm text-ink">{notice}</div>}
          {!requiresOtp ? <form onSubmit={handleSubmit} className="space-y-5" autoComplete="on">
            <div><label htmlFor="login-email" className="mb-2 block font-geist text-label-sm font-medium text-ink">Email address</label><div className="relative"><FiMail aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-mute text-sm" /><input id="login-email" name="username" autoComplete="username" type="email" value={email} onChange={e => { setEmail(e.target.value); setUnverified(false); setError(""); }} placeholder="you@example.com" className="text-input w-full pl-10" required disabled={loading} /></div></div>
            <div><div className="mb-2 flex items-center justify-between"><label htmlFor="login-password" className="block font-geist text-label-sm font-medium text-ink">Password</label>
              <Link to="/forgot-password" className="text-link text-body-sm font-medium">Forgot password?</Link></div><div className="relative"><FiLock aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-mute text-sm" /><input id="login-password" name="password" autoComplete="current-password" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className="text-input w-full pl-10 pr-12" required disabled={loading} /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className="password-toggle" disabled={loading}>{showPassword ? <FiEyeOff aria-hidden="true" className="text-sm" /> : <FiEye aria-hidden="true" className="text-sm" />}</button></div></div>
            <button type="submit" className="btn-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-50" aria-busy={loading} disabled={loading}>{loading ? "Signing you in..." : <>Sign in <FiArrowRight /></>}</button>
          </form> : <form key="verify" onSubmit={verifyOtp} className="space-y-5"><div><label htmlFor="login-otp" className="mb-2 block font-geist text-label-sm font-medium text-ink">Login code</label><div className="relative"><FiKey aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-mute text-sm" /><input id="login-otp" autoFocus name="otp" inputMode={challenge ? "text" : "numeric"} autoComplete="one-time-code" type="text" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder={challenge ? "Authenticator or recovery code" : "Enter the 6-digit code"} className="text-input w-full pl-10" required disabled={loading} /></div></div><button type="submit" className="btn-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-50" aria-busy={loading} disabled={loading}>{loading ? "Verifying..." : "Verify and sign in"}</button></form>}
          <div className="mt-5 text-center text-body-sm text-body">
            {requiresOtp ? (
              <button type="button" className="min-h-11 font-medium text-link" disabled={loading} onClick={changeAccount}>
                Sign in with another account
              </button>
            ) : (
              <>New to BTS? <Link to="/register" className="inline-flex min-h-11 items-center font-medium text-link">Create account</Link></>
            )}
          </div>
          <p className="flex items-center gap-2 mt-8 border-t border-hairline pt-5 font-geist text-body-sm text-body"><FiShield aria-hidden="true" /> Never share your password or login code.</p>
    </AuthLayout>
  );
}
