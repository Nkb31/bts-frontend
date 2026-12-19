import { merchants } from "../services/merchants";
import HistorySearch from "./HistorySearch";
import { useEffect, useState } from "react";
import api from "../services/api";

const money = value => (value / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });

function Breakdown({ reply, ask, busy }) {
  const peak = Math.max(1, ...reply.chart.map(item => item.value));
  return <figure className="my-3 space-y-2 text-body-sm">
    <figcaption className="font-medium">{reply.title}</figcaption>
    {reply.chart.map(({ label, value }) => <div key={label}>
      <div className="flex flex-wrap justify-between gap-x-2 tabular-nums">
        {reply.title === "Outgoing by category"
          ? <button disabled={busy} className="text-link underline" onClick={() => ask(label + " trend")}>{label} trend</button>
          : <span>{label}</span>}
        <span>{money(value)}</span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-hairline-soft">
        <div className="h-full rounded-full bg-link" style={{ width: value / peak * 100 + "%" }} />
      </div>
    </div>)}
  </figure>;
}

export function Assistant({ token, analytics }) {
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState(null);
  const [busy, setBusy] = useState(false);

  const [memory, setMemory] = useState(null);
  const [context, setContext] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/insights/memory", { headers: { Authorization: "Bearer " + token }, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setMemory(data.enabled);
          if (data.topic) setContext(old => old || data.topic);
        }
      }).catch(() => { if (!controller.signal.aborted) setMemory("offline"); });
    return () => controller.abort();
  }, [token]);

  async function remember(enabled) {
    setBusy(true);
    try {
      await api.put("/api/insights/memory", { enabled }, { headers: { Authorization: "Bearer " + token } });
      setMemory(enabled);
      if (!enabled) {
        setContext("");
        setReply(null);
        setQuery("");
      }
    } catch {
      setReply({ answer: "Couldn’t update memory. Try again." });
    } finally { setBusy(false); }
  }

  async function ask(question) {
    if (busy || !question.trim()) return;
    setQuery(question);
    const lookup = !/\b(like|related to|similar to)\b/i.test(question) && !/\b(trend|summary|recap|breakdown|spending)\b/i.test(question) && /\b(show|list|find|search)\b/i.test(question) && /\b(payments?|transfers?|transactions?|deposits?|sent|received|spent|food|shopping|bills|rent|transport)\b/i.test(question);
    if (lookup || /\b(over|above|under|below|more than|less than|between|exactly)\s*(?:₹|rs\.?|inr)?\s*\d/i.test(question)) {
      setReply({ search: question });
      return;
    }
    setBusy(true);
    setReply(null);
    try {
      const { data } = await api.post("/api/insights/ask", { question, context: context || undefined }, {
        headers: { Authorization: `Bearer ${token}` }, timeout: 12000,
      });
      if (data.context) setContext(data.context);
      setReply(data);
    } catch (error) {
      setReply({ answer: error.response?.data?.message || "Couldn’t reach the assistant. Try again later." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="feature-card mb-8 rounded-2xl p-5 sm:p-6 font-geist text-ink" aria-label="Ask BTS">
      <h2 className="text-heading-lg font-medium">Ask BTS</h2>
      <p className="text-body-sm text-mute">Ask about spending, budgets, savings goals or how BTS works. Read-only.</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" disabled={busy || typeof memory !== "boolean"} checked={memory === true}
            onChange={event => remember(event.target.checked)} /> Remember topic
        </label>
        <span className="text-mute">{memory === "offline" ? "Memory settings unavailable" : memory === true
          ? "Saves the next monthly topic across visits. Turn off to delete." : "Topics stay on this page unless enabled."}</span>
      </div>
      {context && <p className="mt-2 text-body-sm break-words">Last topic · {context}{" "}
        <button className="text-link underline" disabled={busy} onClick={() => ask(context.endsWith("last month") ? "And this month?" : "And last month?")}>
          {context.endsWith("last month") ? "And this month?" : "And last month?"}
        </button></p>}
      {analytics?.recap && <div className="mt-4 border-l-2 border-link pl-3 text-body-sm">
        <p className="font-medium">Monthly recap · {analytics.months.at(-2).month}</p>
        <p>{analytics.recap}</p>
        <button disabled={busy} className="text-link underline" onClick={() => ask("Summary last month")}>View breakdown</button>
      </div>}
      <form className="mt-4 flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); ask(query); }}>
        <input className="text-input min-w-0 flex-1" aria-label="Question" maxLength={240} required
          placeholder="How much did I spend last month?" disabled={busy} value={query}
          onChange={e => { setQuery(e.target.value); setReply(null); }} />
        <button className="btn-primary-sm" disabled={busy || !query.trim()}>{busy ? "Checking…" : "Ask"}</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-body-sm text-link">
        {["Find payments like dining", "Monthly summary", "Spending trend", "Budget tips", "Savings goals", "Show payments between ₹500 and ₹2,000", "How is the forecast calculated?"].map(q =>
          <button key={q} disabled={busy} onClick={() => ask(q)} className="hover:underline">{q}</button>)}
      </div>
      {reply?.search && <HistorySearch key={reply.search} question={reply.search} />}
      {reply && !reply.search && <div role="status" className="mt-4 rounded-lg bg-link-soft p-4 break-words">
        <p>{reply.answer}</p>
        {reply.matches?.map((item, index) => <div key={index} className="mt-3 flex flex-wrap justify-between gap-2 border-t border-hairline pt-3 text-body-sm">
          <div className="min-w-0">
            <p>{item.category}{item.note && " · " + item.note}</p>
            <p className="text-mute">{new Date(item.date).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })} · Ref …{item.reference}</p>
          </div>
          <strong className="tabular-nums">{money(item.amount)}</strong>
        </div>)}
        {reply.chart?.length > 0 && <Breakdown reply={reply} ask={ask} busy={busy} />}
        {reply.goals?.map((goal, index) => <div key={index} className="my-3 text-body-sm">
          <p className="font-medium">{goal.name} · {money(goal.balance)} of {money(goal.target)}</p>
          <progress className="w-full" aria-label={goal.name} max={goal.target} value={Math.max(0, Math.min(goal.balance, goal.target))} />
          <p>{goal.projection}</p>
        </div>)}
        {reply.followUp && <button className="mt-2 text-link underline" onClick={() => ask(reply.followUp)}>{reply.followUp}</button>}
        {reply.source && (reply.method && reply.answer !== reply.source ? (
          <details className="mt-2 text-body-sm text-mute">
            <summary className="cursor-pointer text-link">
              BTS help · selected by {reply.method === "qwen" ? "Qwen" : "Ollama"}
            </summary>
            <p className="mt-2">{reply.source}</p>
          </details>
        ) : (
          <p className="mt-1 text-body-sm text-mute">{reply.method ? "BTS help" : reply.source}</p>
        ))}
      </div>}
    </section>
  );
}

export function TransferCheck({ token, note, amount, category, onChoose }) {
  const matches = merchants(note);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  async function check() {
    setBusy(true);
    try {
      const { data } = await api.post("/api/insights/preview", { note, amount: amount ? Number(amount) : null },
        { headers: { Authorization: `Bearer ${token}` }, timeout: 5000 });
      setResult(data);
    } catch (error) {
      setResult({ error: error.response?.data?.message || "Transfer check unavailable." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="md:col-span-3 text-body-sm">
      <button type="button" className="font-medium text-link hover:underline disabled:opacity-60"
        disabled={busy || (!note.trim() && !amount)} onClick={check}>
        {busy ? "Checking…" : "Check amount and suggest category"}
      </button>
      {matches.length > 0 && <p className="mt-2 text-body-sm text-mute">Possible merchant · {matches.join(", ")}</p>}
      {result && <div role="status" className="mt-2 space-y-1 text-body">
        {result.error || <>
          {note && <p>{!result.category ? "No category match." : result.category === category
            ? "Category matches your note." : <button type="button" className="text-link underline"
              onClick={() => onChoose(result.category)}>Use {result.category}</button>}</p>}
          {amount && <p>{result.flagged === null ? "Amount check needs 20 previous outgoing transfers."
            : result.flagged ? "Unusually large amount. Double-check the recipient and amount."
            : "No unusual amount detected. Always verify the recipient."}</p>}
          {Number.isFinite(result.anomalyScore) && <p>Amount anomaly score · {(result.anomalyScore * 100).toFixed(1)} / 100</p>}
          <p className="text-mute">Trained on simulated transfers. This score cannot estimate the chance of fraud.</p>
        </>}
      </div>}
    </div>
  );
}
