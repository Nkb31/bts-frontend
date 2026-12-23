import WorkspaceHeader from "../components/WorkspaceHeader";
import { FiPieChart, FiTrendingUp, FiFileText, FiChevronDown, FiTarget } from "react-icons/fi";
import StatementReader from "../components/StatementReader";
import Outlook from "../components/Outlook";
import HistorySearch from "../components/HistorySearch";
import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import api from "../services/api";

const tools = [["Budget & goals", FiPieChart], ["Activity", FiTrendingUp], ["Statements", FiFileText]];


const money = paise => (paise / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const monthName = p => new Date(p + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const day = date => new Date(date).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" });
const card = "feature-card min-w-0 rounded-2xl p-5 sm:p-6";
const field = "text-input min-w-0 w-full";
const title = "text-heading-lg font-medium";
const options = () => ({ headers: { Authorization: "Bearer " + localStorage.getItem("token") } });

function Meter({ value, target, name }) {
  const percent = Math.max(0, value / target * 100);
  return <div className="my-4 h-2 rounded-full bg-hairline-soft" role="meter" aria-label={name + " progress"}
    aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.min(100, Math.floor(percent))}>
    <div className="h-full rounded-full bg-link" style={{ width: Math.min(percent, 100) + "%" }} />
  </div>;
}

function BudgetSummary({ spent, limit, saved }) {
  const preview = limit > 0 && limit !== saved;
  const cap = limit > 0 ? limit : saved;
  const used = cap ? Math.round(spent / cap * 100) : 0;
  const over = cap && spent > cap;
  return (
    <div className="budget-summary" aria-live="polite" data-over={Boolean(over)}>
      <div>
        <span>{preview ? "Preview" : "This month"} · {cap ? over ? "Over budget" : "Remaining" : "Sent"}</span>
        <strong>{money(cap ? Math.abs(cap - spent) : spent)}</strong>
        <span>{cap ? money(spent) + " sent of " + money(cap) : "Set a limit to track spending."}</span>
      </div>
      {cap > 0 && <div className="budget-ring" aria-label={used + "% of budget used"}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="43" />
          <circle cx="50" cy="50" r="43" pathLength="100" strokeDasharray="100"
            strokeDashoffset={100 - Math.min(100, used)} />
        </svg>
        <b>{used > 999 ? "999%+" : used + "%"}</b>
      </div>}
    </div>
  );
}

function BudgetComparison({ forecast, spent, limit, saved }) {
  if (!(forecast > 0)) return null;
  const cap = limit || saved;
  const scale = Math.max(forecast, spent, cap || 0);
  const difference = cap - Math.max(forecast, spent);
  return <div className="budget-compare">
    <div className="flex flex-wrap justify-between gap-1">
      <strong>Month-end estimate</strong><span>{money(forecast)}</span>
    </div>
    <div className="estimate-track" aria-hidden="true">
      <i style={{ width: forecast / scale * 100 + "%" }} />
      <i style={{ width: spent / scale * 100 + "%" }} />
      {spent >= forecast && <b className="forecast-position" style={{ left: forecast / scale * 100 + "%" }} />}
      {cap > 0 && <b style={{ left: cap / scale * 100 + "%" }} />}
    </div>
    <div className="estimate-key"><span>Sent</span><span>Forecast</span>{cap > 0 && <span>Limit</span>}</div>
    <p aria-live="polite">
      {spent > forecast ? "Spending has already passed the estimate. " : ""}
      {cap > 0 && (spent > cap ? "You’ve exceeded this limit." :
        difference < 0 ? "The estimate is " + money(-difference) + " over this limit." :
        money(difference) + " left under this limit " + (spent > forecast ? "so far." : "at the estimated pace."))}
    </p>
  </div>;
}

function GoalCalculator({ balance, amount, saved }) {
  const [months, setMonths] = useState(12);
  const target = amount || saved;
  if (!(target > 0)) return null;
  const remaining = Math.max(0, target - balance);
  return <div className="goal-calculator">
    <div aria-live="polite">
      <span>{amount && amount !== saved ? "Goal preview" : "Savings plan"}</span>
      <strong>{remaining ? money(Math.ceil(remaining / months)) + " per month" : "Target reached"}</strong>
      <p>{remaining ? money(remaining) + " left to reach " + money(target) + "." : "Your balance covers this target."}</p>
    </div>
    {remaining > 0 && <>
      <label>Time to goal <b>{months} {months === 1 ? "month" : "months"}</b>
        <input type="range" min="1" max="36" value={months} aria-label="Months to reach goal"
          onChange={e => setMonths(Number(e.target.value))} />
      </label>
      <p>Assumes equal monthly additions and no other balance changes. No transfers are scheduled.</p>
    </>}
  </div>;
}

function Target({ id, name, target, onSaved, forecast, previous, spent, balance, savingGoal = false }) {

  const [amount, setAmount] = useState(target ? String(target / 100) : "");
  const draft = Math.round(Number(amount) * 100);
  const [removing, setRemoving] = useState(false);
  const [label, setLabel] = useState(name || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(remove) {
    setBusy(true);
    setError("");
    try {
      await api.put("/api/plans", { key: id, name: label, target: remove ? null : Math.round(Number(amount) * 100) }, options());
      const item = savingGoal ? "Savings goal" : "Monthly budget";
      setRemoving(false);
      onSaved(item + (remove ? " removed." : " saved."));
    } catch { setError("Couldn’t update your plan. Check the amount and try again."); }
    finally { setBusy(false); }
  }
  return (
    <form className="target-editor mt-4 space-y-3" onSubmit={e => { e.preventDefault(); if (!removing && !busy) save(false); }}>
      {!savingGoal && <>
        <BudgetSummary spent={spent} saved={target} limit={draft} />
        <BudgetComparison forecast={forecast} spent={spent} limit={draft > 0 ? draft : 0} saved={target} />
        <div className="budget-shortcuts">
          {previous > 0 && <button type="button" disabled={busy} onClick={() => setAmount(String(previous / 100))}>Last month · {money(previous)}</button>}
          {forecast > 0 && <button type="button" disabled={busy} onClick={() => setAmount(String(Math.max(forecast, spent) / 100))}>
            {forecast < spent ? "Sent so far" : "Forecast"} · {money(Math.max(forecast, spent))}
          </button>}
          {amount !== (target ? String(target / 100) : "") && <button type="button" disabled={busy} onClick={() => setAmount(target ? String(target / 100) : "")}>Reset</button>}
        </div>
      </>}
      {savingGoal && <label className="block">Goal name<input disabled={busy} required maxLength={60} className={field} aria-label="Goal name" placeholder="Goal name"
        value={label} onChange={e => setLabel(e.target.value)} /></label>}
      <label className="block" htmlFor={"target-" + id}>{savingGoal ? "Goal amount" : "Monthly limit"} (INR)</label>
      <div className="target-row">
        <input id={"target-" + id} disabled={busy} required type="number" min="0.01" max="90071992547409" step="0.01" inputMode="decimal"
          className="text-input min-w-0 flex-1" aria-label={savingGoal ? "Goal amount in INR" : "Budget in INR"}
          placeholder="Amount in INR" value={amount} onChange={e => setAmount(e.target.value)} />
        <button disabled={busy || removing} className="btn-primary-sm">{busy ? "Saving…" : target ? "Update" : savingGoal ? "Set goal" : "Set budget"}</button>
      </div>
      {savingGoal && <GoalCalculator balance={balance} amount={draft > 0 ? draft : 0} saved={target} />}
      {target && (removing ? <div className="remove-plan">
        <span>Remove this {savingGoal ? "goal" : "budget"}?</span>
        <button type="button" disabled={busy} onClick={() => setRemoving(false)}>Keep</button>
        <button type="button" className="text-error" disabled={busy} onClick={() => save(true)}>Remove</button>
      </div> : <button type="button" className="text-body-sm text-link hover:underline" disabled={busy} onClick={() => setRemoving(true)}>
        Remove {savingGoal ? "goal" : "budget"}</button>)}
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
  const [params, setParams] = useSearchParams();
  const tab = tools.find(([name]) => name.toLowerCase() === params.get("view"))?.[0] || tools[0][0];
  const goalId = params.get("goal");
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
  const ready = Boolean(data);
  useEffect(() => {
    if (ready && goalId && tab === "Budget & goals") {
      document.getElementById("goal-" + goalId)?.focus();
    }
  }, [ready, goalId, tab]);
  if (!localStorage.getItem("token") || expired) return <Navigate to="/login" replace />;
  const budget = data?.budget;
  const month = data?.periods.at(-1);

  return <main className="workspace tools-page container-responsive min-h-screen space-y-6 pb-10 text-ink">
    <WorkspaceHeader reviewer={data?.reviewer} title="Financial planning" label="Planning tools" tools={data?.goals.length ? tools : null}
      selection={tab} onSelect={name => setParams(name === tools[0][0] ? {} : { view: name.toLowerCase() })} />
    {message && <p role="status" className="tool-message">{message}</p>}
    {!data && !message && <div className="account-skeleton" role="status" aria-label="Loading your plan" />}
    {data && (!data.goals.length ? <Link className="text-link" to="/dashboard#accounts">Create an account to start planning</Link> : <>
      <div hidden={tab !== "Budget & goals"} className="planning-view">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className={card}>
          <p className="section-eyebrow mb-2">{monthName(month)}</p>
          <h2 className={title}>Monthly budget</h2>
          <p className="mt-1 text-body-sm text-mute">Only transfers outside your accounts count toward this limit.</p>
          <Target spent={data.spent} forecast={data.forecast} previous={data.history?.at(-1)?.outgoing}
            key={month + "-" + (budget?.limit || 0)} id={month} target={budget?.limit} onSaved={load} />
          {budget && <>
            <div className="mt-4 rounded-xl bg-link-soft p-4 text-body-sm">
              <strong>Saved budget · {money(budget.limit)}</strong>
              <p>{budget.remaining < 0 ? money(-budget.remaining) + " over budget." :
                money(budget.remaining) + " left. To stay within budget, average up to " + money(budget.daily) + " per day over the remaining " + budget.days + (budget.days === 1 ? " day, including today." : " days, including today.")}</p>
              {budget.largest && <p className="mt-2">Largest category · {budget.largest[0]} at {money(budget.largest[1])}</p>}
            </div>
          </>}
          {data.forecast > 0 && data.ranges && <button className="min-h-11 text-sm text-link" onClick={() => setParams({ view: "activity" })}>Explore forecast ranges →</button>}
          {data.forecast > 0 && !data.ranges && <div className="mt-4 border-t border-hairline pt-4 text-body-sm">
            <p>How the estimate is calculated</p>
            <p className="text-mute">{data.method === "Neural network" ? "Experimental forecast trained on simulated data" : "Four-month average"}</p>
            {data.pattern && <p className="mt-2">Five-month spending pattern · {data.pattern}</p>}
          </div>}
        </section>
        <section className={card}>
          <h2 className={title + " flex items-center gap-2"}><FiTarget className="text-link" />Savings goals</h2>
          <p className="mt-1 text-body-sm text-mute">Each goal tracks an account balance. No money is set aside.</p>
          {data.goals.map(g => <details className="mt-4 border-t border-hairline pt-4" key={g.account} open={data.goals.length === 1 || goalId === g.account || undefined}>
            <summary id={"goal-" + g.account} className="goal-title">
              <span><strong>{g.name || "Set a goal"}</strong><small>Account …{g.account.slice(-8)}</small></span>
              <span>{money(g.balance)}{g.target && <small>of {money(g.target)} · {Math.min(100, Math.max(0, Math.floor(g.balance / g.target * 100)))}%</small>}</span>
              <FiChevronDown />
              {g.target && <Meter name={g.name} value={g.balance} target={g.target} />}
            </summary>
            {g.target && <>
              <p>{g.projection}</p>
              {g.balance < g.target && <p className="text-body-sm text-mute">Based on median monthly net transfers over three complete months, including internal transfers and excluding funding. Assumes the same pace continues.</p>}</>}
            <Target key={g.name + "-" + (g.target || 0)} id={g.account} balance={g.balance} savingGoal name={g.name} target={g.target} onSaved={load} />
          </details>)}
        </section>
      </div>
      </div>
      <div className="planning-view space-y-5" hidden={tab !== "Activity"}>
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
      </div>
      <div className="planning-view space-y-5" hidden={tab !== "Statements"}>
        <Statements goals={data.goals} periods={data.periods} />
        <StatementReader />
      </div>
    </>)}
  </main>;
}
