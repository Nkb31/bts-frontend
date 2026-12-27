import { demoMilestone } from "../services/demoMilestone";
import { useState } from "react";
import { Link } from "react-router-dom";
import Brand from "../components/Brand";
import Balance from "../components/Balance";
import { Waves } from "../components/CardArt";
import CashFlow from "../components/CashFlow";
import TransactionHistory from "../components/TransactionHistory";
import TransferDialog from "../components/TransferDialog";
import ThemeToggle from "../components/ThemeToggle";
import { openingBalance, sampleFlow } from "./sampleFlow";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export default function Demo() {
  const [hidden, setHidden] = useState(false);
  const [amount, setAmount] = useState("2500");
  const [review, setReview] = useState(null);
  const [history, setHistory] = useState([]);
  const sent = history.reduce((sum, item) => sum + item.amount, 0);
  const balance = openingBalance - sent;
  const data = {
    ...sampleFlow,
    months: sampleFlow.months.map(month => month.month !== "2026-06" ? month : {
      ...month, outgoing: month.outgoing + sent * 100,
      categories: { ...month.categories, Bills: month.categories.Bills + sent * 100 },
    }),
  };

  function confirm() {
    demoMilestone("completed");
    const completed = { ...review, _id: "DEMO-" + (history.length + 1), createdAt: "2026-06-15T12:00:00+05:30", status: "COMPLETED" };
    setHistory([completed, ...history]);
    setAmount(String(Math.min(review.amount, balance - review.amount)));
    setReview(completed);
  }

  return (
    <main id="main-content" className="workspace container-responsive min-h-screen pb-12" tabIndex={-1}>
      <header className="flex items-center justify-between gap-2 py-5">
        <Link to="/" aria-label="BTS home"><Brand /></Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/register" onClick={() => demoMilestone("signup")}
            className="inline-flex min-h-11 items-center whitespace-nowrap px-2 text-sm font-medium text-link">Create account</Link>
        </div>
      </header>
      <p className="section-eyebrow">Sample dashboard · June 2026</p>
      <h1>Try a transfer</h1>
      <p className="text-body mb-6">Practice with sample funds. No real money moves.</p>
      <section className="hero-card relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <Waves />
        <div className="relative grid items-center gap-6 md:grid-cols-2">
          <div>
            <Balance hidden={hidden} onToggle={() => setHidden(!hidden)} amounts={[money.format(balance)]} />
            <p className="mt-4 text-white/85" role="status">{sent ? money.format(sent) + " sent in this demo" : "Sample account •••• 0127"}</p>
            <button className="mt-3 min-h-11 underline underline-offset-4" onClick={() => { setHistory([]); setAmount("2500"); }}>Reset demo</button>
          </div>
          <form className="sample-payment grid gap-4" onSubmit={event => {
            event.preventDefault();
            setReview({ fromAccount: "48290127", toAccount: "Sample payee •••• 0712", amount: Number(amount), category: "Bills" });
          }}>
            <p className="sample-payee"><span aria-hidden="true">SP</span> Sample payee · 0712</p>
            <label>Amount in rupees
              <input type="number" inputMode="numeric" min="1" max={balance} required value={amount}
                onChange={event => setAmount(event.target.value)} className="text-input mt-2 w-full" />
            </label>
            <div className="amount-options" role="group" aria-label="Suggested amounts">
              {[500, 1000, 2500].map(value => <button key={value} type="button" disabled={value > balance}
                aria-pressed={Number(amount) === value} onClick={() => setAmount(String(value))}>₹{value.toLocaleString("en-IN")}</button>)}
            </div>
            <p className="sample-remaining" role="status">{Number(amount) > balance ? "Exceeds sample balance" :
              <>Balance after transfer <strong>{hidden ? "••••••" : money.format(balance - Math.max(Number(amount), 0))}</strong></>}</p>
            <button className="btn-primary" disabled={!balance}>{balance ? "Review sample transfer" : "Reset to try again"}</button>
          </form>
        </div>
      </section>
      <CashFlow data={data} />
      {history.length > 0 && <TransactionHistory hidden={hidden} demo transactions={history.slice(0, 50)} accounts={[{ _id: "48290127" }]} />}
      <Link to="/" className="auth-return">Back to home</Link>
      {review && <TransferDialog demo transfer={review} onConfirm={confirm} onClose={() => setReview(null)} />}
    </main>
  );
}
