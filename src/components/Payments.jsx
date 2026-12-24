import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowUpRight, FiCalendar, FiClock, FiUsers } from "react-icons/fi";
import useRequestKey from "../services/useRequestKey";

const card = "banking-panel feature-card min-w-0 rounded-2xl p-4 sm:p-6";
const field = "text-input w-full min-w-0 mt-1";
const money = paise => (paise / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const date = value => new Date(value).toLocaleString("en-IN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
}) + " IST";
const repeat = { once: "Once", weekly: "Weekly", monthly: "Monthly" };
const open = item => item.status === "active" || item.status === "paused";
const suffix = id => "…" + id.slice(-8);

function Timeline({ schedules, confirm, busy }) {
  const [history, setHistory] = useState(false);
  const rows = schedules.filter(item => open(item) !== history)
    .sort((a, b) => (Date.parse(a.due) - Date.parse(b.due)) * (history ? -1 : 1));
  return <section className={card}>
    <h2><FiClock />Payment timeline</h2>
    <div className="session-filters" role="group" aria-label="Scheduled payment view">
      <button aria-pressed={!history} onClick={() => setHistory(false)}>Upcoming &amp; paused</button>
      <button aria-pressed={history} onClick={() => setHistory(true)}>History</button>
    </div>
    <ol className="payment-timeline" key={String(history)}>
      {rows.map(item => <li key={item._id} data-state={item.status}>
        <div><strong>{item.name}</strong><strong>{money(item.amountPaise)}</strong></div>
        <p>{date(item.due)}</p>
        <div><span className="capitalize">{item.status} · {repeat[item.frequency]}</span>
          {open(item) && <button disabled={busy} onClick={() => confirm({ type: "cancel", item })}>Cancel schedule</button>}
        </div>
        {item.status === "paused" && <p>{item.failure} Cancel and create a new schedule to restart.</p>}
      </li>)}
    </ol>
    {!rows.length && <p role="status" className="timeline-empty">{history ? "Completed and cancelled schedules will appear here." : "No upcoming or paused payments."}</p>}
  </section>;
}

export default function Payments({ data, accounts, run, busy }) {
  const [keyFor, resetKey] = useRequestKey();
  const [recipient, setRecipient] = useState("");
  const [search, setSearch] = useState("");
  const [review, setReview] = useState(null);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const form = useRef(null);
  const active = accounts.filter(a => a.status === "Active" && a.currency === "INR");
  const payee = data.payees.find(p => p._id === recipient);
  const matches = data.payees.filter(p => (p.name + " " + p.account).toLowerCase().includes(search.trim().toLowerCase()));
  const { type, item, draft } = review || {};

  useEffect(() => {
    if (review) dialog.current.showModal();
  }, [review]);

  function confirm(action) {
    setError("");
    setReview(action);
  }

  function preview(event) {
    event.preventDefault();
    if (!payee) return;
    const { from, amount, frequency, due } = form.current.elements;
    if (from.value === payee.account) {
      from.setCustomValidity("Choose a different source account.");
      return from.reportValidity();
    }
    const start = Date.parse(due.value + ":00+05:30");
    if (!Number.isFinite(start) || start <= Date.now()) {
      due.setCustomValidity("Choose a future start time in India.");
      return due.reportValidity();
    }
    const iso = new Date(start).toISOString();
    const amountPaise = Math.round(Number(amount.value) * 100);
    confirm({ type: "schedule", item: payee, draft: {
      from: from.value, payee: payee._id, due: iso, frequency: frequency.value, amountPaise,
      key: keyFor(from.value, payee._id, amountPaise, iso, frequency.value),
    } });
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (draft && Date.parse(draft.due) <= Date.now()) {
      setError("The start time has passed. Edit the schedule to choose a later time.");
      return;
    }
    const body = draft ? { ...draft, password: event.currentTarget.elements.password.value } : { id: item._id };
    const failure = await run("/banking/" + type, body, () => {
      if (draft) {
        resetKey();
        form.current.reset();
        setRecipient("");
      }
      if (type === "remove" && recipient === item._id) setRecipient("");
      dialog.current.close();
    });
    if (failure) setError(failure);
  }

  function choose(id) {
    setRecipient(id);
    form.current.elements.from.setCustomValidity("");
  }

  return <div className="payments-center">
    <section className={card}>
      <h2><FiCalendar />Schedule a transfer</h2>
      {!active.length ? <Link className="payment-link" to="/dashboard#accounts">View accounts to get started with an active INR account</Link> :
        !data.payees.length ? <a className="payment-link" href="#beneficiary-name">Save a beneficiary to schedule a payment</a> :
        <form ref={form} className="schedule-fields" onSubmit={preview}>
          <label>From<select name="from" className={field} onChange={e => e.target.setCustomValidity("")}>
            {active.map(a => <option value={a._id} key={a._id}>{suffix(a._id)} · INR</option>)}
          </select></label>
          <label>To<select name="payee" required value={payee?._id || ""} className={field} onChange={e => choose(e.target.value)}>
            <option value="" disabled>Choose beneficiary</option>
            {data.payees.map(p => <option key={p._id} value={p._id}>{p.name} · {suffix(p.account)}</option>)}
          </select></label>
          <label>Amount in INR<input className={field} name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" required placeholder="0.00" /></label>
          <label>Start time in India (IST)<input className={field} type="datetime-local" name="due" required onChange={e => e.target.setCustomValidity("")} /></label>
          <label>Repeat<select name="frequency" className={field}>
            {Object.entries(repeat).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select></label>
          <button disabled={busy} className="btn-primary-sm">Review schedule</button>
        </form>}
    </section>
    <Timeline schedules={data.schedules} confirm={confirm} busy={busy} />
    <section className={card + " beneficiary-book"}>
      <h2><FiUsers />Beneficiaries</h2>
      <form className="schedule-fields" onSubmit={e => {
        e.preventDefault();
        const entry = e.currentTarget;
        run("/banking/payee", Object.fromEntries(new FormData(entry)), () => { entry.reset(); setSearch(""); });
      }}>
        <label>Name<input id="beneficiary-name" name="name" required maxLength={60} className={field} /></label>
        <label>Account ID<input name="account" required pattern="[a-fA-F0-9]{24}" title="Enter a 24-character account ID" className={field} /></label>
        <button disabled={busy} className="btn-primary-sm">Save beneficiary</button>
      </form>
      {data.payees.length > 0 && <input type="search" className={field} placeholder="Search by name or account ID" aria-label="Search beneficiaries"
        value={search} onChange={e => setSearch(e.target.value)} />}
      {search && !matches.length && <p role="status">No matching beneficiaries.</p>}
      {matches.map(p => {
        const linked = data.schedules.some(s => s.payee === p._id && open(s));
        return <div className="beneficiary-row" key={p._id}>
          <span aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>
          <div><strong>{p.name}</strong><small>{p.account}</small></div>
          <div className="beneficiary-actions">
            {active.length > 0 && <button disabled={busy} onClick={() => {
              choose(p._id);
              form.current.elements.amount.focus();
              form.current.scrollIntoView({ block: "center" });
            }}>Schedule <FiArrowUpRight /></button>}
            {linked ? <small>Linked schedule</small> :
              <button disabled={busy} onClick={() => confirm({ type: "remove", item: p })}>Remove</button>}
          </div>
        </div>;
      })}
    </section>
    <dialog ref={dialog} className="payment-review transfer-dialog" aria-labelledby="payment-title"
      onCancel={event => { if (busy) event.preventDefault(); }} onClose={() => setReview(null)}>
      {review && <form onSubmit={submit}>
        <h2 id="payment-title">{draft ? "Review schedule" : type === "cancel" ? "Cancel schedule?" : "Remove beneficiary?"}</h2>
        {type !== "remove" && <p className="review-amount">{money((draft || item).amountPaise)}</p>}
        <dl>
          <div><dt>Recipient</dt><dd>{item.name}</dd></div>
          <div><dt>Account ID</dt><dd>{item.account || item.to}</dd></div>
          {type !== "remove" && <>
            <div><dt>From</dt><dd>{suffix((draft || item).from)}</dd></div>
            <div><dt>Scheduled for</dt><dd>{date((draft || item).due)}</dd></div>
            <div><dt>Repeat</dt><dd>{repeat[(draft || item).frequency]}</dd></div>
          </>}
        </dl>
        {draft && <>
          {draft.frequency !== "once" && <p className="text-body-sm mb-3">Repeats until cancelled or paused.</p>}
          <label className="block text-left">Current password<input className={field} autoComplete="current-password" name="password" type="password" required /></label>
        </>}
        {error && <p role="alert">{error}</p>}
        <div className="review-actions mt-5">
          <button type="button" disabled={busy} onClick={() => dialog.current.close()}>{draft ? "Edit" : "Back"}</button>
          <button className="btn-primary" aria-busy={busy} disabled={busy}>{busy ? "Saving…" : draft ? "Confirm schedule" : type === "cancel" ? "Cancel schedule" : "Remove beneficiary"}</button>
        </div>
      </form>}
    </dialog>
  </div>;
}
