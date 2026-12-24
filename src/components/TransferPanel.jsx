import TransferDialog from "./TransferDialog";
import { TransferCheck } from "./Insights";
import useRequestKey from "../services/useRequestKey";
import { useState } from "react";
import { FaExchangeAlt } from "react-icons/fa";
import api from "../services/api";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

function TransferPanel({ balances, source, setSource, payees = [], accounts, token, onComplete }) {
  const [requestKey, resetKey] = useRequestKey();
  const fromAccount = accounts.some(a => a._id === source) ? source : "";
  const [toAccount, setToAccount] = useState("");
  const [category, setCategory] = useState("Other");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const [review, setReview] = useState(null);

  const destination = toAccount.trim();
  const sameAccount = fromAccount && destination.toLowerCase() === fromAccount.toLowerCase();
  const ownAccounts = accounts.filter(a => a._id !== fromAccount);
  const recipients = payees.filter(p => !accounts.some(a => a._id === p.account));
  const recipient = recipients.find(p => p.account === destination);
  const own = ownAccounts.some(a => a._id === destination);
  const balance = balances?.[fromAccount];
  const showBalance = Number.isFinite(balance);
  const remaining = showBalance && Number(amount) > 0
    ? (Math.round(balance * 100) - Math.round(Number(amount) * 100)) / 100
    : null;

  const reviewTransfer = (event) => {
    event.preventDefault();
    setStatus({ type: "", message: "" });
    if (sameAccount) return;
    if (!fromAccount || !destination || Number(amount) <= 0) {
      setStatus({ type: "error", message: "Choose a source account, enter a destination account, and use a valid amount." });
      return;
    }
    setReview({ fromAccount, toAccount: destination, amount: Number(amount), category, description });
  };

  const submitTransfer = async () => {
    if (submitting || review._id) return;
    setSubmitting(true);
    try {
      const { data } = await api.post("/api/transactions", {
        ...review,
        idempotencyKey: requestKey(review.fromAccount, review.toAccount, review.amount, review.category, review.description),
      }, { headers: { Authorization: `Bearer ${token}` } });
      if (!data.transaction?._id) throw new Error("Missing transaction reference");
      setReview(data.transaction);
      resetKey();
      setCategory("Other");
      setDescription("");
      setAmount("");
      setToAccount("");

      onComplete();
    } catch (err) {
      setReview(null);
      setStatus({ type: "error", message: err.response?.data?.message || "Could not confirm the transfer. Check recent activity before retrying." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="feature-card-elevated" aria-labelledby="transfer-heading">
      <div className="flex items-start justify-between gap-4 mb-6"><div><p className="section-eyebrow mb-2">Move money</p><h2 id="transfer-heading" tabIndex={-1} className="font-geist font-medium text-heading-lg text-ink">Send a transfer</h2><p className="font-geist text-body-sm text-body mt-1">Move funds securely between active accounts.</p></div><span className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full bg-link-soft text-link text-xl" aria-hidden="true"><FaExchangeAlt /></span></div>
      {status.message && <div role={status.type === "error" ? "alert" : "status"} aria-live="polite" className={`rounded-sm px-4 py-3 mb-5 text-body-sm ${status.type === "error" ? "bg-error-deep/10 text-error-deep" : "bg-cyan-soft text-ink"}`}>{status.message}</div>}
      <form onSubmit={reviewTransfer}>
        <fieldset disabled={submitting} className="grid min-w-0 grid-cols-1 md:grid-cols-3 gap-4 [&>label]:min-w-0">
        <div className="transfer-route md:col-span-3">
          <label>From account
            <select name="fromAccount" value={fromAccount} onChange={e => setSource(e.target.value)} className="text-input w-full mt-2" required>
              <option disabled value="">Choose an account</option>
              {accounts.map(a => <option key={a._id} value={a._id}>{a._id.slice(-8)} · {a.currency}</option>)}
            </select>
          </label>
          {(ownAccounts.length > 0 || recipients.length > 0) && <label>Send to
            <select className="text-input w-full mt-2" value={recipient || own ? destination : ""} onChange={e => setToAccount(e.target.value)}>
              <option value="">Enter ID manually</option>
              {recipients.length > 0 && <optgroup label="Saved beneficiaries">
                {recipients.map(p => <option key={p._id} value={p.account}>{p.name} · {p.account.slice(-6)}</option>)}
              </optgroup>}
              {ownAccounts.length > 0 && <optgroup label="My accounts">
                {ownAccounts.map(a => <option key={a._id} value={a._id}>My account · {a._id.slice(-8)}</option>)}
              </optgroup>}
            </select>
          </label>}
        </div>
        <label className="md:col-span-3 text-label-sm text-ink">Destination account
          <input name="toAccount" value={toAccount} onChange={e => setToAccount(e.target.value)} autoCapitalize="none" spellCheck={false}
            aria-invalid={Boolean(sameAccount)} aria-describedby={sameAccount ? "destination-error" : undefined}
            className="text-input w-full mt-2" placeholder="Paste account ID…" required />
          {sameAccount && <span id="destination-error" role="alert" className="block mt-2 text-error-deep">Choose a different destination account.</span>}
        </label>
        <div className="transfer-value md:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm">
            <label htmlFor="send-amount">Amount</label>
            {showBalance && <span className="text-body">Balance {money.format(balance)}</span>}
          </div>
          <div className="transfer-number">
            <span aria-hidden="true">₹</span>
            <input id="send-amount" name="amount" type="number" min="0.01" step="0.01" inputMode="decimal"
              value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" required />
            <span>INR</span>
          </div>
          <div className="amount-options" role="group" aria-label="Quick amounts">
            {[500, 1000, 2000].map(value => <button key={value} type="button"
              aria-pressed={Number(amount) === value} onClick={() => setAmount(String(value))}>
              ₹{value.toLocaleString("en-IN")}
            </button>)}
          </div>
          {showBalance && <p aria-live="polite" className="text-body-sm text-body min-h-5">
            {remaining === null ? "Enter an amount to preview your balance."
              : remaining < 0 ? <span className="text-error-deep">Amount exceeds the displayed balance.</span>
              : <>Estimated balance after transfer <strong>{money.format(remaining)}</strong></>}
          </p>}
        </div>
        <label className="font-geist text-label-sm text-ink">Category
          <select className="text-input w-full mt-2" value={category} onChange={e => setCategory(e.target.value)}>
            {["Other", "Food", "Shopping", "Transport", "Bills", "Rent"].map(c => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="font-geist text-label-sm text-ink md:col-span-2">Note for recipient
          <input className="text-input w-full mt-2" maxLength={120} value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional" />
        </label>
        <TransferCheck key={JSON.stringify([amount, description])} token={token} note={description} amount={amount} category={category} onChoose={setCategory} />
        <div className="md:col-span-3"><button type="submit" aria-busy={submitting} disabled={submitting || Boolean(sameAccount) || accounts.length === 0} className="btn-primary w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed">{submitting ? "Processing…" : "Review transfer"}</button></div>
        </fieldset>
      </form>
      {review && <TransferDialog recipientName={review._id ? undefined : recipient?.name} transfer={review} busy={submitting}
        onConfirm={submitTransfer} onClose={() => setReview(null)} />}
    </section>
  );
}

export default TransferPanel;
