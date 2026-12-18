import { useRef } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiArrowUpRight, FiLayers, FiRepeat, FiActivity, FiX } from "react-icons/fi";
import ThemeToggle from "../components/ThemeToggle";
import Brand from "../components/Brand";
import CardArt from "../components/CardArt";

const features = [
  [FiLayers, "Multiple accounts", "See each balance and your total in one place."],
  [FiRepeat, "Direct transfers", "Send money using a recipient’s account ID."],
  [FiActivity, "Recent activity", "Track incoming and outgoing transfers."],
];

export default function LandingPage() {
  const guide = useRef(null);
  return (
    <div className="landing-shell">
      <header className="home-nav">
        <Link to="/" aria-label="BTS home"><Brand /></Link>
        <nav aria-label="Main">
          <ThemeToggle />
          <Link to="/login">Sign in</Link>
          <Link to="/register" className="open-link">Open account <FiArrowUpRight /></Link>
        </nav>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className="intro">
          <div className="intro-copy">
            <p className="kicker">Personal banking</p>
            <h1>Move money<br /> <span>with clarity.</span></h1>
            <p className="summary">Manage your accounts, send money, and track every transfer from one simple dashboard.</p>
            <div className="actions">
              <Link to="/register" className="btn-primary">Create account <FiArrowRight /></Link>
              <button onClick={() => guide.current.showModal()}>How it works</button>
            </div>
          </div>
          <CardArt />
        </section>
        <section className="benefits" aria-label="Banking features">
          {features.map(([Icon, title, detail]) => (
            <article key={title}>
              <Icon aria-hidden="true" />
              <div><h2>{title}</h2><p>{detail}</p></div>
            </article>
          ))}
        </section>
      </main>
      <footer>© 2026 Bank Transaction System</footer>
      <dialog ref={guide} aria-labelledby="guide-heading">
        <button aria-label="Close" onClick={() => guide.current.close()}><FiX /></button>
        <h2 id="guide-heading">How it works</h2>
        <ol>
          <li>Register with your name, email, and password.</li>
          <li>Sign in and create a bank account on your dashboard.</li>
          <li>Choose a funded account, enter the recipient’s account ID and amount, then send the transfer.</li>
        </ol>
        <Link to="/register" className="btn-primary">Get started <FiArrowRight /></Link>
      </dialog>
    </div>
  );
}
