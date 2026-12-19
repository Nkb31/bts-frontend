import StatementReader from "../components/StatementReader";
import Outlook from "../components/Outlook";
import HistorySearch from "../components/HistorySearch";
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";
import api from "../services/api";

const money = paise => (paise / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const monthName = p => new Date(p + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const day = date => new Date(date).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" });
const card = "feature-card min-w-0 rounded-2xl p-5 sm:p-6";
const field = "text-input min-w-0 w-full";
const title = "text-heading-lg font-medium";
const options = () => ({ headers: { Authorization: "Bearer " + localStorage.getItem("token") } });

function Meter({ value, target }) {
  const percent = Math.max(0, value / target * 100);
  return <div className="my-4 h-2 rounded-full bg-hairline-soft" role="meter" aria-label="Progress"
    aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.min(100, Math.round(percent))}>
    <div className="h-full rounded-full bg-link" style={{ width: Math.min(percent, 100) + "%" }} />
  </div>;
}

function Target({ id, name, target, onSaved, suggestion, savingGoal = false }) {
  const [amount, setAmount] = useState(target ? String(target / 100) : "");
  const [label, setLabel] = useState(name || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(remove) {
    setBusy(true);
    setError("");
    try {
      await api.put("/api/plans", { key: id, name: label, target: remove ? null : Math.round(Number(amount) * 100) }, options());
      await onSaved(remove ? "Removed." : "Saved.");
    } catch { setError("Couldn’t update your plan. Check the amount and try again."); }
    finally { setBusy(false); }
  }
  return (
    <form className="mt-4 space-y-3" onSubmit={e => { e.preventDefault(); save(false); }}>
      {suggestion > 0 && <button type="button" className="text-body-sm text-link hover:underline"
        onClick={() => setAmount(String(suggestion / 100))}>Use {money(suggestion)} as a starting budget</button>}
      {savingGoal && <input required maxLength={60} className={field} aria-label="Goal name" placeholder="Goal name"
        value={label} onChange={e => setLabel(e.target.value)} />}
      <div className="flex flex-wrap items-center gap-2">
        <input required type="number" min="0.01" max="90071992547409" step="0.01" inputMode="decimal"
          className="text-input min-w-0 flex-1" aria-label={savingGoal ? "Goal amount in INR" : "Budget in INR"}
          placeholder="Amount in INR" value={amount} onChange={e => setAmount(e.target.value)} />
        <button disabled={busy} className="btn-primary-sm">{target ? "Update" : savingGoal ? "Set goal" : "Set budget"}</button>
      </div>
      {target && <button type="button" className="text-body-sm text-link hover:underline" disabled={busy} onClick={() => save(true)}>
        Remove {savingGoal ? "goal" : "budget"}</button>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

function Statements({ goals, periods }) {
  const [account, choose] = useState(goals[0].account);
  const [period, select] = useState(periods.at(-1));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function download() {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.get("/api/plans/statement/" + account + "/" + period, { ...options(), responseType: "blob" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(data);
      link.download = "BTS-" + account.slice(-8) + "-" + period + ".pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch { setError("Couldn’t download the statement. Please try again."); }
    finally { setBusy(false); }
  }
  return <section className={card}>
    <h2 className={title}>Account statements</h2>
    <div className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
      <label>Account<select className={field + " mt-2"} value={account} onChange={e => choose(e.target.value)}>
        {goals.map(g => <option key={g.account} value={g.account}>…{g.account.slice(-8)}</option>)}</select></label>
      <label>Month<select className={field + " mt-2"} value={period} onChange={e => select(e.target.value)}>
        {[...periods].reverse().map(p => <option key={p} value={p}>{monthName(p)}</option>)}</select></label>
      <button disabled={busy} onClick={download} className="btn-primary-sm">{busy ? "Preparing…" : "Download PDF"}</button>
    </div>
    {error && <p role="alert">{error}</p>}
  </section>;
}

export default function Plans() {
  const [data, setData] = useState(null);
  const [message, setMessage] = useState("");
  const [expired, setExpired] = useState(false);
  const [revision, setRevision] = useState(0);
  function load(notice) {
    setMessage(notice);
    setRevision(value => value + 1);
  }
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    const controller = new AbortController();
    api.get("/api/plans", { ...options(), signal: controller.signal }).then(response => {
      if (!controller.signal.aborted) setData(response.data);
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error.response?.status === 401) setExpired(true);
      else setMessage("Couldn’t refresh your plan. Please reload.");
    });
    return () => controller.abort();
  }, [revision]);
  if (!localStorage.getItem("token") || expired) return <Navigate to="/login" replace />;
  const budget = data?.budget;
  const month = data?.periods.at(-1);

  return <main id="main-content" className="container-responsive min-h-screen space-y-6 py-8 font-geist text-ink">
    <div className="flex items-center justify-between"><Link to="/dashboard" className="text-link">← Dashboard</Link><ThemeToggle /></div>
    <h1 className="text-3xl font-medium tracking-tight">Financial planning</h1>
    <p role="status">{message || (!data && "Loading your plan…")}</p>
    {data && (!data.goals.length ? <Link className="text-link" to="/dashboard#accounts">Create an account to start planning</Link> : <>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className={card}>
          <p className="section-eyebrow mb-2">{monthName(month)}</p>
          <h2 className={title}>Monthly budget</h2>
          <p className="mt-4 text-3xl font-medium tabular-nums">{money(data.spent)}</p>
          <p className="text-body-sm text-mute">Sent outside your accounts{budget && " · " + money(budget.limit) + " budget"}</p>
          {budget && <>
            <Meter value={data.spent} target={budget.limit} />
            <div className="rounded-xl bg-link-soft p-4 text-body-sm">
              <p>{budget.remaining < 0 ? money(-budget.remaining) + " over budget." :
                money(budget.remaining) + " left. To stay within budget, average up to " + money(budget.daily) + " per day over the remaining " + budget.days + (budget.days === 1 ? " day, including today." : " days, including today.")}</p>
              {budget.largest && <p className="mt-2">Largest category · {budget.largest[0]} at {money(budget.largest[1])}</p>}
            </div>
          </>}
          {data.forecast > 0 && !data.ranges && <div className="mt-4 border-t border-hairline pt-4 text-body-sm">
            <p>Estimated outflow · {money(data.forecast)}</p>
            <p className="text-mute">{data.method === "Neural network" ? "Experimental forecast trained on simulated data" : "Four-month average"}</p>
            {data.pattern && <p className="mt-2">Five-month spending pattern · {data.pattern}</p>}
          </div>}
          <Target suggestion={data.forecast ? Math.max(data.forecast, data.spent) : null} key={budget?.limit || 0} id={month} target={budget?.limit} onSaved={load} />
        </section>
        <section className={card}>
          <h2 className={title}>Savings goals</h2>
          <p className="mt-1 text-body-sm text-mute">Each goal tracks an account balance. No money is set aside.</p>
          {data.goals.map(g => <details className="mt-4 border-t border-hairline pt-4" key={g.account} open={data.goals.length === 1 || undefined}>
            <summary className="cursor-pointer break-words">{g.name || "Set a goal"} · …{g.account.slice(-8)} · {money(g.balance)}</summary>
            {g.target && <><Meter value={g.balance} target={g.target} />
              <p>Target · {money(g.target)}</p>
              <p>{g.projection}</p>
              {g.balance < g.target && <p className="text-body-sm text-mute">Based on median monthly net transfers over three complete months, including internal transfers and excluding funding. Assumes the same pace continues.</p>}</>}
            <Target key={g.target || 0} id={g.account} savingGoal name={g.name} target={g.target} onSaved={load} />
          </details>)}
        </section>
      </div>
      <Outlook data={data} />
      <section className={card}>
        <h2 className={title}>Possible recurring payments</h2>
        <p className="mt-1 text-body-sm text-mute">Same recipient and amount around the same day for three consecutive months.</p>
        {!data.recurring.length && <p className="mt-4">No monthly patterns found yet.</p>}
        {data.recurring.map(r => <div key={r.recipient + ":" + r.amount} className="mt-4 flex flex-wrap justify-between gap-2 border-t border-hairline pt-3">
          <span>{r.category} · …{r.recipient} · Last sent {day(r.last)}</span><strong>{money(r.amount)}</strong>
        </div>)}
      </section>
      <HistorySearch />
      <StatementReader />
      <Statements goals={data.goals} periods={data.periods} />
    </>)}
  </main>;
}
