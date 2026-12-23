import { demoMilestone } from "../services/demoMilestone";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiArrowUpRight, FiLayers, FiRepeat, FiActivity, FiX, FiPlayCircle } from "react-icons/fi";
import ThemeToggle from "../components/ThemeToggle";
import Brand from "../components/Brand";
import CashFlow from "../components/CashFlow";
import DemoPlayer from "../components/DemoPlayer";
import CardArt from "../components/CardArt";

import { openingBalance, sampleFlow } from "./sampleFlow";

const current = sampleFlow.months.at(-1);
const peak = Math.max(...sampleFlow.months.map(month => month.incoming));
const features = [
  [FiLayers, "Multiple accounts", "See each balance and your total in one place."],
  [FiRepeat, "Direct transfers", "Send money using a recipient’s account ID."],
  [FiActivity, "Recent activity", "Track incoming and outgoing transfers."],
];

export default function LandingPage() {
  const [accountView, setAccountView] = useState(false);
  const video = useRef(null);
  const guide = useRef(null);
  return (
    <div className="landing-shell">
      <header className="home-nav">
        <Link to="/" aria-label="BTS home"><Brand /></Link>
        <nav aria-label="Main">
          <Link className="preview-link" to="/demo" onClick={() => demoMilestone("try")}>Try demo</Link>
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
            <p className="summary">Check your balances, send money, and see where it goes each month.</p>
            <div className="actions">
              <Link to="/register" className="btn-primary">Create account <FiArrowRight /></Link>
              <button onClick={() => video.current.watch()}><FiPlayCircle /> Watch demo</button>
            </div>
          </div>
          <div className="hero-showcase">
            <CardArt pausedView={accountView} />
            {accountView && (
              <section className="account-preview" aria-label="Sample account">
                <div className="preview-summary">
                  <span>Sample balance</span>
                  <strong>₹{openingBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong>
                  <span>June 2026</span>
                </div>
                <div className="preview-bars" aria-hidden="true">
                  {sampleFlow.months.map((month, i) => (
                    <i key={month.month} style={{ height: month.incoming / peak * 100 + "%", animationDelay: i * 45 + "ms" }} />
                  ))}
                </div>
                <div className="preview-totals">
                  <span>Money in<strong>₹{(current.incoming / 100).toLocaleString("en-IN")}</strong></span>
                  <span>Money out<strong>₹{(current.outgoing / 100).toLocaleString("en-IN")}</strong></span>
                </div>
                <Link to="/demo" onClick={() => demoMilestone("try")}>Try a transfer <FiArrowRight /></Link>
              </section>
            )}
            <div role="group" aria-label="Banking preview" className="preview-switch">
              <button aria-pressed={!accountView} onClick={() => setAccountView(false)}>Card</button>
              <button aria-pressed={accountView} onClick={() => setAccountView(true)}>Account</button>
            </div>
          </div>
        </section>
        <section className="benefits" aria-label="Banking features">
          {features.map(([Icon, title, detail]) => (
            <article key={title}>
              <Icon aria-hidden="true" />
              <div><h2>{title}</h2><p>{detail}</p></div>
            </article>
          ))}
        </section>
        <section className="tour preview" id="preview" aria-labelledby="preview-title">
          <div>
            <p className="kicker">Interactive preview · Sample data</p>
            <h2 id="preview-title">Where did your money go?</h2>
            <p className="summary">Select a month to compare incoming and outgoing transfers and see spending by category.</p>
            <Link className="guide-link" to="/demo" onClick={() => demoMilestone("try")}>Try the dashboard <FiArrowRight /></Link>
          </div>
          <CashFlow data={sampleFlow} />
        </section>
        <DemoPlayer ref={video} onGuide={() => guide.current.showModal()} />
      </main>
      <footer><span>© 2026 Bank Transaction System</span><a href="#main-content">Back to top ↑</a></footer>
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
