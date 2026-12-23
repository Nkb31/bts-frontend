import "@fontsource/instrument-serif/latin-400-italic.css";
import { demoMilestone } from "../services/demoMilestone";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiArrowUpRight, FiLayers, FiRepeat, FiActivity, FiX, FiPlus, FiPlayCircle } from "react-icons/fi";
import ThemeToggle from "../components/ThemeToggle";
import Brand from "../components/Brand";
import CashFlow from "../components/CashFlow";
import DemoPlayer from "../components/DemoPlayer";
import CardArt from "../components/CardArt";

import { openingBalance, sampleFlow } from "./sampleFlow";

const current = sampleFlow.months.at(-1);
const peak = Math.max(...sampleFlow.months.map(month => month.incoming));
const questions = [
  ["Does BTS move real money?", "No. BTS is a banking simulation. All balances and payments are fictional. You don’t need a bank account or card details."],
  ["Can I try it without signing up?", "Yes. Open the demo to send a sample payment and explore your balance and spending. Reset the demo or reload the page to start again."],
  ["What does creating an account do?", "A BTS profile lets you return to your simulated accounts, transfer history, budgets and goals. Use a fictional name, an email you can access and a unique password."],
  ["How do I get back into my account?", <>Use <Link to="/forgot-password">password reset</Link> with your registered email. If you enabled an authenticator, you can also use a saved recovery code at the verification step.</>],
];
const sampleAmount = 2500;
const rupees = amount => amount.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const breakdown = [
  [FiLayers, "Starting balance", openingBalance],
  [FiRepeat, "Sample payment", sampleAmount],
  [FiActivity, "Balance after transfer", openingBalance - sampleAmount],
];

export default function LandingPage() {
  const [accountView, setAccountView] = useState(false);
  const video = useRef(null);
  const guide = useRef(null);
  const privacy = useRef(null);
  const support = useRef(null);
  return (
    <div className="landing-shell" id="top">
      <header className="home-nav">
        <Link to="/" aria-label="BTS home"><Brand /></Link>
        <nav aria-label="Main">
          <Link className="preview-link" to="/demo" onClick={() => demoMilestone("try")}>Try demo</Link>
          <ThemeToggle />
          <Link to="/login">Sign in</Link>
          <Link to="/register" className="open-link">Create account <FiArrowUpRight /></Link>
        </nav>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className="intro">
          <div className="intro-copy">
            <p className="kicker">Banking simulation</p>
            <h1>Move money<br /> <span>with clarity.</span></h1>
            <p className="summary">Practice transfers and budgeting with sample funds. No real money moves.</p>
            <div className="actions">
              <Link to="/demo" onClick={() => demoMilestone("try")} className="btn-primary">Try the dashboard <FiArrowRight /></Link>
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
        <section className="benefits" aria-label="Sample transfer breakdown">
          {breakdown.map(([Icon, title, amount]) => (
            <article key={title}>
              <Icon aria-hidden="true" />
              <div><h2>{title}</h2><p>{rupees(amount)}</p></div>
            </article>
          ))}
        </section>
        <DemoPlayer ref={video} onGuide={() => guide.current.showModal()} />
        <section className="tour preview" id="preview" aria-labelledby="preview-title">
          <div>
            <p className="kicker">Six months of sample data</p>
            <h2 id="preview-title">Where does it go?</h2>
            <p className="summary">Select a month to compare incoming and outgoing transfers and see spending by category.</p>
            <Link className="guide-link" to="/demo" onClick={() => demoMilestone("try")}>Explore sample spending <FiArrowRight /></Link>
          </div>
          <CashFlow data={sampleFlow} />
        </section>
        <section className="home-help" id="help" aria-labelledby="help-heading">
          <div>
            <p className="kicker">Help &amp; support</p>
            <h2 id="help-heading">Before you <em>begin.</em></h2>
            <button className="guide-link" onClick={() => privacy.current.showModal()}>Privacy &amp; data <FiArrowRight /></button>
          </div>
          <div className="home-questions">
            {questions.map(([question, answer]) => <details key={question} name="help">
              <summary>{question}<FiPlus aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>)}
          </div>
        </section>
      </main>
      <footer className="home-footer">
        <div className="footer-main">
          <div>
            <Link to="/" aria-label="BTS home"><Brand /></Link>
            <p>A banking simulator for learning with fictional funds.</p>
          </div>
          <nav aria-label="Explore BTS">
            <h2>Explore</h2>
            <Link to="/demo" onClick={() => demoMilestone("try")}>Sample dashboard</Link>
            <a href="#preview">Cash flow</a>
            <button onClick={() => video.current.watch()}>Watch transfer</button>
          </nav>
          <nav aria-label="Account help">
            <h2>Account</h2>
            <Link to="/register">Create profile</Link>
            <Link to="/login">Sign in</Link>
            <Link to="/forgot-password">Reset password</Link>
          </nav>
          <nav aria-label="Support">
            <h2>Support</h2>
            <a href="#help">FAQs</a>
            <button onClick={() => privacy.current.showModal()}>Privacy &amp; data</button>
            <button onClick={() => support.current.showModal()}>Report a problem</button>
          </nav>
        </div>
        <div className="footer-end"><span>© 2026 Bank Transaction System</span><a href="#top">Back to top ↑</a></div>
      </footer>
      <dialog ref={privacy} className="home-info" aria-labelledby="privacy-heading">
        <button aria-label="Close" onClick={() => privacy.current.close()}><FiX /></button>
        <h2 id="privacy-heading">Privacy &amp; data</h2>
        <p><strong>Public demo.</strong> Sample transfers stay in this page’s memory. Reloading clears them. The browser records demo timing markers locally without form values.</p>
        <p><strong>Signed-in use.</strong> BTS stores profile information, simulated transactions and sign-in history on the server. This browser keeps your sign-in token and preferences. Sign out on shared devices.</p>
        <p><strong>Statements.</strong> The statement reader processes files in your browser. Use fictional statements and never enter real banking credentials.</p>
      </dialog>
      <dialog ref={support} className="home-info" aria-labelledby="support-heading">
        <button aria-label="Close" onClick={() => support.current.close()}><FiX /></button>
        <h2 id="support-heading">Report a problem</h2>
        <p>The BTS issue tracker is public. Describe the page, browser and steps that caused the problem. Leave out personal details, account IDs, passwords and verification codes.</p>
        <a className="guide-link" href="https://github.com/Nkb31/bts-frontend/issues" target="_blank" rel="noopener noreferrer">Open GitHub issues <FiArrowUpRight /></a>
      </dialog>
      <dialog ref={guide} aria-labelledby="guide-heading">
        <button aria-label="Close" onClick={() => guide.current.close()}><FiX /></button>
        <h2 id="guide-heading">How it works</h2>
        <ol>
          <li>Try the sample dashboard without registering.</li>
          <li>Choose an amount and review the sample payment.</li>
          <li>Select Simulate transfer to see your receipt and updated balance.</li>
        </ol>
        <Link to="/register" className="btn-primary">Get started <FiArrowRight /></Link>
      </dialog>
    </div>
  );
}
