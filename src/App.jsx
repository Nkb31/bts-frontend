import Demo from "./pages/Demo";
import { lazy, Suspense, useLayoutEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation, useNavigationType } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import ErrorPage from "./pages/ErrorPage";

function PageUnavailable() {
  return <main id="main-content" tabIndex={-1} className="container-responsive py-12 text-ink">
    <h1 className="text-heading-lg font-medium">This page couldn’t load</h1>
    <p role="alert" className="my-4 text-body">Check your connection, then reload the page.</p>
    <div className="flex flex-wrap gap-3">
      <button className="btn-primary-sm" onClick={() => window.location.reload()}>Reload page</button>
      <a className="btn-ghost-sm" href="/">Go home</a>
    </div>
  </main>;
}

function loadPage(importPage) {
  return lazy(() => importPage().catch(() => ({ default: PageUnavailable })));
}

const Login = loadPage(() => import("./components/Login"));
const Register = loadPage(() => import("./components/Register"));
const ForgotPassword = loadPage(() => import("./components/ForgotPassword"));
const VerifyEmail = loadPage(() => import("./pages/VerifyEmail"));
const Dashboard = loadPage(() => import("./pages/Dashboard"));
const Banking = loadPage(() => import("./pages/Banking"));
const Plans = loadPage(() => import("./pages/Plans"));
const Reviews = loadPage(() => import("./pages/Reviews"));

const pageNames = {
  "/": "Banking simulation", "/demo": "Interactive demo", "/login": "Sign in",
  "/verify-email": "Verify email", "/register": "Create account", "/forgot-password": "Reset password",
  "/dashboard": "Account overview", "/banking": "Manage banking", "/plans": "Financial planning",
  "/reviews": "Transfer reviews", "/401": "Sign in required", "/403": "Access denied", "/500": "Service error",
};

function PageStart() {
  const { key, hash, pathname } = useLocation();
  const navigation = useNavigationType();
  useLayoutEffect(() => {
    document.title = (pageNames[pathname.replace(/\/$/, "") || "/"] || "Page not found") + " · BTS";
    if (navigation !== "POP" && !hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [key, hash, navigation, pathname]);
  return null;
}

function App() {
  return (
    <BrowserRouter>
      <PageStart />
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Suspense fallback={
        <main id="main-content" tabIndex={-1} className="container-responsive py-10">
          <p role="status" className="text-body">Loading page…</p>
          <div className="account-skeleton mt-5" aria-hidden="true" />
        </main>
      }>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/banking" element={<Banking />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/401" element={<ErrorPage status={401} />} />
          <Route path="/403" element={<ErrorPage status={403} />} />
          <Route path="/500" element={<ErrorPage status={500} />} />
          <Route path="*" element={<ErrorPage status={404} />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
