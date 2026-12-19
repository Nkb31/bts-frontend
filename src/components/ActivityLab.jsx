import { useState } from "react";
import api from "../services/api";

const pct = n => (n * 100).toFixed(1) + "%";

export default function ActivityLab({ token }) {
  const [history, setHistory] = useState([15, 12, 8, 4, 2]);
  const [result, show] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function simulate(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const { data } = await api.post("/api/reviews/activity", { history: history.map(Number) },
        { headers: { Authorization: "Bearer " + token }, timeout: 6000 });
      show(data);
    } catch (err) {
      setMessage(err.response?.data?.message || "Activity simulation unavailable. Try again.");
    } finally { setBusy(false); }
  }

  return <section aria-label="Activity lab" className="feature-card my-5 rounded-2xl p-4 text-body-sm sm:p-6">
    <h2 className="text-heading-lg font-medium">Activity lab</h2>
    <p className="mt-1 text-mute">Model a fictional customer’s monthly outgoing transfer counts, oldest first. Inactivity means no outgoing transfers next month. It does not establish that someone has left the bank.</p>
    <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={simulate}>
      <div className="grid w-full max-w-lg grid-cols-5 gap-2">
        {history.map((value, i) => <label key={i} className="min-w-0">M{i+1}
          <input className="text-input mt-1 w-full min-w-0 px-1" type="number" min="0" max="100" step="1" required
            value={value} disabled={busy} onChange={e => {
              setHistory(history.map((n,j) => i === j ? e.target.value : n));
              show(null);
              setMessage("");
            }} />
        </label>)}
      </div>
      <button className="btn-primary-sm" disabled={busy || !history.some(Number)}>{busy ? "Running…" : "Simulate activity"}</button>
    </form>
    {!history.some(Number) && <p className="mt-2">Include at least one month with activity.</p>}
    {message && <p role="alert">{message}</p>}
    {result && <div className="mt-5 space-y-4">
      <div role="status" className="rounded-xl bg-link-soft p-4">
        <p className="font-medium">{result.segments[result.group].name} activity · {pct(result.probability)} estimated chance of inactivity in the simulation</p>
        <p className="mt-1">K-means assigns the activity group. Logistic regression estimates the probability from the five counts.</p>
      </div>
      <h3 className="font-medium">Predicted and observed inactivity · {result.metrics.samples.toLocaleString("en-IN")} held-out simulations</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {result.segments.map((s,i) => <div key={i} className={"rounded-xl border p-3 " + (i === result.group ? "border-link" : "border-hairline")}>
          <p className="font-medium">{s.name} · {s.customers}</p>
          <div className="my-3 flex h-24 items-end gap-2">
            {s.counts.map((n,j) => <div key={j} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center text-xs">
              <span>{n.toFixed(1)}</span><span className="mt-1 rounded-t bg-link" style={{ height: n / Math.max(...result.segments.flatMap(g => g.counts)) * 70 + "%" }} />
            </div>)}
          </div>
          <p className="text-mute">Mean transfers · M1 to M5</p>
          <p className="mt-2">Predicted {pct(s.predicted)} · Observed {pct(s.observed)}</p>
        </div>)}
      </div>
      <p>ROC AUC {result.metrics.auc.toFixed(3)} · Brier score {result.metrics.brier.toFixed(3)} · Constant baseline {result.metrics.baseline.toFixed(3)}</p>
      <p className="text-mute">Lower Brier scores mean smaller probability errors. All examples are synthetic. This tool has no access to customer histories.</p>
    </div>}
  </section>;
}
