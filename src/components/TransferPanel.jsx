import { TransferCheck } from "./Insights";
import useRequestKey from "../services/useRequestKey";
import { useState } from "react";
import { FaExchangeAlt } from "react-icons/fa";
import api from "../services/api";

function TransferPanel({ payees = [], accounts, token, onComplete }) {
  const [requestKey, resetKey] = useRequestKey();
  const [fromAccount, setFromAccount] = useState(accounts[0]?._id || "");
  const [toAccount, setToAccount] = useState("");
  const [category, setCategory] = useState("Other");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const submitTransfer = async (event) => {
    event.preventDefault();
    setStatus({ type: "", message: "" });
    if (!fromAccount || !toAccount || Number(amount) <= 0) {
      setStatus({ type: "error", message: "Choose a source account, enter a destination account, and use a valid amount." });
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/api/transactions", {
        fromAccount,
        toAccount: toAccount.trim(),
        amount: Number(amount), category, description,
        idempotencyKey: requestKey(fromAccount, toAccount.trim(), Number(amount), category, description),
      }, { headers: { Authorization: `Bearer ${token}` } });
      resetKey();
      setCategory("Other");
      setDescription("");
      setAmount("");
      setToAccount("");
      setStatus({ type: "success", message: "Transfer completed successfully." });
      onComplete();
    } catch (err) {
      setStatus({ type: "error", message: err.response?.data?.message || "Transfer failed. Check the account ID and balance, then try again." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="feature-card-elevated" aria-labelledby="transfer-heading">
      <div className="flex items-start justify-between gap-4 mb-6"><div><p className="section-eyebrow mb-2">Move money</p><h2 id="transfer-heading" className="font-geist font-medium text-heading-lg text-ink">Send a transfer</h2><p className="font-geist text-body-sm text-body mt-1">Move funds securely between active accounts.</p></div><span className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full bg-link-soft text-link text-xl" aria-hidden="true"><FaExchangeAlt /></span></div>
      {status.message && <div role={status.type === "error" ? "alert" : "status"} aria-live="polite" className={`rounded-sm px-4 py-3 mb-5 text-body-sm ${status.type === "error" ? "bg-error-deep/10 text-error-deep" : "bg-cyan-soft text-ink"}`}>{status.message}</div>}
      <form onSubmit={submitTransfer}>
        <fieldset disabled={submitting} className="grid min-w-0 grid-cols-1 md:grid-cols-3 gap-4 [&>label]:min-w-0">
        <label className="font-geist text-label-sm text-ink">From account<select name="fromAccount" value={accounts.some(a => a._id === fromAccount) ? fromAccount : ""} onChange={(event) => setFromAccount(event.target.value)} className="text-input w-full mt-2" required><option disabled value="">Choose an active account</option>{accounts.map((account) => <option key={account._id} value={account._id}>{account._id.slice(-8)} · {account.currency}</option>)}</select></label>
        {payees.length > 0 && <label className="font-geist text-label-sm text-ink md:col-span-2">Saved beneficiary
          <select className="text-input w-full mt-2" value={payees.some(p => p.account === toAccount) ? toAccount : ""}
            onChange={event => setToAccount(event.target.value)}>
            <option value="">Enter account manually</option>
            {payees.map(p => <option key={p._id} value={p.account}>{p.name} · {p.account.slice(-6)}</option>)}
          </select>
        </label>}
        <label className="font-geist text-label-sm text-ink">Destination account<input name="toAccount" value={toAccount} onChange={(event) => setToAccount(event.target.value)} className="text-input w-full mt-2" placeholder="Paste account ID…" required /></label>
        <label className="font-geist text-label-sm text-ink">Amount<input name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} className="text-input w-full mt-2" placeholder="0.00" required /></label>
        <label className="font-geist text-label-sm text-ink">Category
          <select className="text-input w-full mt-2" value={category} onChange={e => setCategory(e.target.value)}>
            {["Other", "Food", "Shopping", "Transport", "Bills", "Rent"].map(c => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="font-geist text-label-sm text-ink md:col-span-2">Note for recipient
          <input className="text-input w-full mt-2" maxLength={120} value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional" />
        </label>
        <TransferCheck key={JSON.stringify([amount, description])} token={token} note={description} amount={amount} category={category} onChoose={setCategory} />
        <div className="md:col-span-3"><button type="submit" disabled={submitting || accounts.length === 0} className="btn-primary w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed">{submitting ? "Processing…" : "Send transfer"}</button></div>
        </fieldset>
      </form>
    </section>
  );
}

export default TransferPanel;
