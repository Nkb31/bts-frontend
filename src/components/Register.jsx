import AuthLayout, { PasswordFields, ResendVerification } from "./AuthLayout";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUser, FiMail } from "react-icons/fi";
import api from "../services/api";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [registered, setRegistered] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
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
      const res = await api.post("/api/auth/register", { username: name, email, password });
      if (!res.data.token) {
        setPassword("");
        setConfirmPassword("");
        setRegistered(true);
        return;
      }
      try { sessionStorage.removeItem("bts.readPayments"); } catch { /* Storage unavailable. */ }
      localStorage.setItem("token", res.data.token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (registered) return (
    <AuthLayout title="Check your inbox" subtitle={<>Open the verification link sent to <strong>{email}</strong>. The link expires in 24 hours.</>} icon={FiMail}>
      <ResendVerification address={email} />
      <Link className="auth-return" to="/login">Back to sign in</Link>
    </AuthLayout>
  );

  return (
    <AuthLayout title="Create account" subtitle="Create a simulation profile. Use a fictional name and an email you can access." error={error}>
      <form onChange={() => setError("")} onSubmit={handleSubmit} className="access-form">
        <div>
          <label htmlFor="register-name">Full name</label>
          <div className="relative">
            <FiUser className="field-icon" aria-hidden="true" />
            <input id="register-name" name="name" autoComplete="name" value={name} onChange={e => setName(e.target.value)}
              placeholder="Your full name" required disabled={loading} className="text-input w-full pl-10" />
          </div>
        </div>
        <div>
          <label htmlFor="register-email">Email address</label>
          <div className="relative">
            <FiMail className="field-icon" aria-hidden="true" />
            <input id="register-email" name="email" type="email" autoComplete="username" value={email}
              onChange={e => setEmail(e.target.value)} required disabled={loading}
              placeholder="you@example.com" className="text-input w-full pl-10" />
          </div>
        </div>
        <PasswordFields prefix="register" password={password} setPassword={setPassword}
          confirmation={confirmPassword} setConfirmation={setConfirmPassword} disabled={loading} />
        <button type="submit" className="btn-primary w-full" aria-busy={loading} disabled={loading}>{loading ? "Creating account…" : "Create Account"}</button>
      </form>
      <p className="text-center text-body-sm text-body">Already have an account? <Link className="auth-return" to="/login">Sign in</Link></p>
    </AuthLayout>
  );
}
