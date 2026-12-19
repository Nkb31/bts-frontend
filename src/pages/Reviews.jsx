import ScreeningReport from "../components/ScreeningReport";
import Network from "../components/Network";
import InvestigationLab from "../components/InvestigationLab";
import ActivityLab from "../components/ActivityLab";
import PaymentStream from "../components/PaymentStream";
import { listen } from "../services/live";
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";
import api from "../services/api";

const labels = { OPEN: "Needs review", SUSPICIOUS: "Suspicious", CLEARED: "Cleared" };
const money = value => (value / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const date = value => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const button = "btn-ghost-sm disabled:opacity-50";

function Backlog({ initial, token, busy }) {
  const [queue, setQueue] = useState(initial);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const active = queue?.active;
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    let timer;
    async function poll() {
      try {
        const { data } = await api.get("/api/reviews/queue", {
          headers: { Authorization: "Bearer " + token }, signal: controller.signal, timeout: 6000,
        });
        if (controller.signal.aborted) return;
        setQueue(data);
        setError("");
        if (!data?.active) return;
      } catch {
        if (controller.signal.aborted) return;
        setError("Couldn’t refresh progress. Retrying.");
      }
      timer = setTimeout(poll, 4000);
    }
    timer = setTimeout(poll, 2000);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [active, token]);

  async function submit() {
    setSending(true);
    setError("");
    try {
      const { data } = await api.post("/api/reviews/queue", {}, { headers: { Authorization: "Bearer " + token } });
      setQueue(data);
    } catch { setError("Couldn’t queue screening. Refresh to check its status."); }
    finally { setSending(false); }
  }

  return <div className="my-4 flex flex-wrap items-center gap-3 text-body-sm">
    <button className={button} disabled={busy || active || sending} onClick={submit}>
      {sending ? "Submitting…" : active ? "Processing backlog…" : "Process backlog"}
    </button>
    <p role="status">{error || (queue ? "Background screening · " + queue.status + " · " + queue.processed + " processed" +
      (queue.status === "retrying" ? " · Next attempt " + date(queue.due) :
        queue.status === "failed" ? " · Check the service before retrying." :
        queue.status === "completed" ? " · Refresh to see the latest results." : "")
      : "Screen outstanding transfers in the background, 25 at a time.")}</p>
  </div>;
}

function Inference({ stats, metrics }) {
  if (!stats || !metrics) return null;
  const total = stats.hits + stats.misses;
  const baseline = stats.baseline;
  const shadow = stats.shadow;
  return <section className="feature-card mt-6 rounded-2xl p-5 text-body-sm">
    <h2 className="text-heading-lg font-medium">Scoring performance</h2>
    {shadow && <div className="my-3 rounded-lg bg-link-soft p-3">
      <h3 className="font-medium">Shadow comparison · {shadow.version.slice(0, 8)}</h3>
      <p>{shadow.percent}% sampling · {shadow.compared} paired previews · {shadow.control} control · {shadow.errors} errors</p>
      <p>Serving flags {shadow.champion} · Shadow flags {shadow.challenger} · {shadow.disagreements} disagreements</p>
      <p>Counts since model startup include repeated previews. Only the serving model opens cases.</p>
    </div>}
    <p className="mt-2">Preview latency · {stats.samples ? stats.p95Ms + " ms at the 95th percentile over " + stats.samples + " requests" : "No previews yet"}</p>
    <p>Score cache · {stats.hits} hits in {total} lookups · {stats.entries} of {stats.capacity} entries</p>
    {baseline && baseline.version !== metrics.version && <div className="mt-4 overflow-x-auto">
      <table className="w-full text-left tabular-nums">
        <caption className="mb-2 text-left">Synthetic holdout comparison</caption>
        <thead><tr><th>Model</th><th>Precision</th><th>Recall</th><th>F1</th></tr></thead>
        <tbody>{[baseline, metrics].map((row, i) => <tr key={row.version}>
          <th className="pr-2 font-medium">{i ? "Serving" : "Baseline"} · {row.version.slice(0, 8)}</th>
          {["precision", "recall", "f1"].map(field => <td key={field}>{(row[field] * 100).toFixed(1)}%</td>)}
        </tr>)}</tbody>
      </table>
    </div>}
  </section>;
}

function Monitoring({ state }) {
  if (!state) return null;
  const { seconds, lastRun, outcome, processed, more, drift } = state;
  return <section className="mt-5 rounded-xl bg-link-soft p-4 text-body-sm">
    <h2 className="font-medium">{seconds ? `Scheduled every ${seconds}s` : "Manual screening"}</h2>
    {outcome && <p>Last scan {date(lastRun)} · {outcome} · {processed} processed{more && " · More waiting"}</p>}
    {drift && <p className="mt-1">{drift.shifted === undefined
      ? `Feature drift · ${drift.samples} of ${drift.required} scores collected`
      : `${drift.shifted ? "Distribution shift detected" : "No shift detected"} · Median ratio KS ${drift.median} · Third-largest ratio KS ${drift.third}`}
      {drift.version && " · Model " + drift.version.slice(0,8)}</p>}
  </section>;
}

function AssistantUsage({ stats }) {
  if (!stats || !stats.requests) return null;
  return <section className="feature-card my-6 rounded-2xl p-5 text-body-sm">
    <h2 className="text-heading-lg font-medium">Ask BTS · model usage</h2>
    <p className="text-mute">Since the local model service started. Ledger calculations run separately.</p>
    <dl className="my-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
      {[["Requests", stats.requests], ["95th percentile", stats.p95Ms + " ms"],
        ["Input tokens", stats.inputTokens || 0], ["Output tokens", stats.outputTokens || 0]].map(([label, value]) =>
        <div key={label}><dt className="text-mute">{label}</dt><dd className="font-medium tabular-nums">{value}</dd></div>)}
    </dl>
    <p>Qwen {stats.qwen || 0} · Ollama {stats.ollama || 0} · Direct retrieval {stats.retrieval || 0} · Tool selections {stats.tool || 0} · Generation failures {stats.generationFailures || 0}</p>
    <p className="text-mute">Latency covers the latest {stats.samples} requests. Token counts include Qwen’s two passes and usage reported by Ollama.</p>
  </section>;
}

function Benchmark({ metrics }) {
  if (!metrics) return <p className="my-6 text-mute">No local training metrics available.</p>;
  return (
    <section className="feature-card my-6 p-5 rounded-2xl">
      <h2 className="font-medium">Synthetic model evaluation</h2>
      <p className="text-body-sm text-mute">Serving model {metrics.version.slice(0, 8)} · {metrics.test_size.toLocaleString()} simulated transfers</p>
      <h3 className="mt-4 font-medium">Logistic regression · opens cases</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {[["Precision", metrics.precision], ["Recall", metrics.recall], ["F1 score", metrics.f1]].map(([name, value]) =>
          <div key={name}>
            <div className="mb-2 flex justify-between text-body-sm"><span>{name}</span><strong>{(value * 100).toFixed(1)}%</strong></div>
            <div className="h-2 rounded-full bg-hairline-soft"><div className="h-full rounded-full bg-link" style={{ width: value * 100 + "%" }} /></div>
          </div>)}
      </div>
      {Number.isFinite(metrics.isolation_f1) && <div className="mt-4 border-t border-hairline pt-3">
        <h3 className="font-medium">Isolation Forest · comparison only</h3>
        <p className="text-body-sm">Precision {(metrics.isolation_precision * 100).toFixed(1)}% · Recall {(metrics.isolation_recall * 100).toFixed(1)}% · F1 {(metrics.isolation_f1 * 100).toFixed(1)}%</p>
      </div>}
    </section>
  );
}

function Explanation({ row }) {
  if (!Number.isFinite(row.anomalyScore)) return null;
  const signed = value => (value > 0 ? "+" : "") + value.toFixed(2);
  return <div className="mt-3 rounded-xl bg-link-soft p-4 text-body-sm">
    <p className="font-medium">Amount anomaly score · {(100 * row.anomalyScore).toFixed(1)} / 100</p>
    <p>Trained on simulations. This score cannot estimate the chance of fraud.</p>
    {typeof row.isolated === "boolean" && <p>Isolation Forest {row.isolated ? "also flagged this amount." : "did not flag this amount."}</p>}
    {[row.medianImpact, row.thirdLargestImpact, row.baseLogOdds].every(Number.isFinite) && <details className="mt-2">
      <summary className="cursor-pointer text-link">How the model scored this amount</summary>
      <p className="mt-2">Linear SHAP measures how each ratio shifts the model’s log odds from its training average. Positive values raise the score.</p>
      <dl className="mt-2 grid grid-cols-[1fr_auto] gap-1 tabular-nums">
        <dt>Baseline log odds</dt><dd>{row.baseLogOdds.toFixed(2)}</dd>
        <dt>Amount ÷ median</dt><dd>{signed(row.medianImpact)}</dd>
        <dt>Amount ÷ third-largest</dt><dd>{signed(row.thirdLargestImpact)}</dd>
      </dl>
    </details>}
  </div>;
}

function Case({ row, submit, busy }) {
  const [reason, setReason] = useState("");
  return (
    <div className="border-t border-hairline p-5">
      <p className="break-all text-body-sm text-mute">Transfer {row._id} · Model {row.version.slice(0, 8)}</p>
      <p className="mt-3">The amount was {row.medianRatio.toFixed(2)}× the median and {row.thirdLargestRatio.toFixed(2)}× the third-largest of {row.historySize} earlier outgoing transfers.</p>
      <p className="mt-1 text-body-sm text-mute">The model flagged an unusual amount. Reviewing it does not change the payment.</p>
      <Explanation row={row} />
      {row.history.length > 0 && <ol className="my-4 space-y-3">
        {row.history.map(event => <li key={event._id} className="border-l-2 border-link pl-3">
          <p className="text-body-sm">{labels[event.status]} · {date(event.at)} · Reviewer …{event.reviewer.slice(-8)}</p>
          <p className="break-words text-body-sm text-mute">{event.reason}</p>
        </li>)}
      </ol>}
      <label className="mt-4 block text-body-sm">Review reason
        <textarea className="text-input mt-2 w-full" maxLength={500} rows={2} value={reason}
          disabled={busy} onChange={e => setReason(e.target.value)} placeholder="Record the evidence for this decision" />
      </label>
      <div className="mt-3 flex flex-wrap gap-3">
        {(row.status === "OPEN" ? ["CLEARED", "SUSPICIOUS"] : ["OPEN"]).map(status =>
          <button key={status} disabled={busy || !reason.trim()} className={status === "SUSPICIOUS" ? button : "btn-primary-sm disabled:opacity-50"}
            onClick={() => submit(row, status, reason)}>{{ OPEN: "Reopen", CLEARED: "Mark cleared", SUSPICIOUS: "Mark suspicious" }[status]}</button>)}
      </div>
    </div>
  );
}

function waitingTime(asOf, openedAt) {
  const hours = Math.floor((Date.parse(asOf) - Date.parse(openedAt)) / 3600000);
  return hours >= 1 ? hours + "h" : "under 1h";
}

export default function Reviews() {
  const token = localStorage.getItem("token");
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("OPEN");
  const [hours, setHours] = useState(0);
  const [order, setOrder] = useState("newest");
  const [page, setPage] = useState(1);
  const [newCases, setNewCases] = useState(false);
  const [network, showNetwork] = useState(false);
  const [lab, showLab] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [redirect, setRedirect] = useState("");
  const headers = { Authorization: "Bearer " + token };

  function failure(error) {
    if ([401, 403].includes(error.response?.status)) {
      setRedirect(error.response.status === 401 ? "/login" : "/403");
    } else setMessage(error.response?.data?.message || "Couldn’t complete the request. Refresh and try again.");
  }

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    api.get("/api/reviews", {
      params: { status, page, ...(status === "OPEN" && { hours, order }) },
      headers: { Authorization: "Bearer " + token }, signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted) setData(data);
    }).catch(error => { if (!controller.signal.aborted) failure(error); });
    return () => controller.abort();
  }, [token, status, page, hours, order, refresh]);

  useEffect(() => {
    if (token && data) return listen(token, changed => {
      if (changed) setNewCases(true);
    }, "/api/reviews/events");
  }, [token, data]);

  function reload(filter = status, number = page) {
    setNewCases(false);
    setData(null);
    setStatus(filter);
    setPage(number);
    setRefresh(value => value + 1);
  }

  async function run(action) {
    setBusy(true);
    setMessage("");
    try { await action(); } catch (error) { failure(error); }
    finally { setBusy(false); }
  }

  function showNewCases() {
    setHours(0);
    setOrder("newest");
    reload("OPEN", 1);
  }

  const scan = () => run(async () => {
    const { data } = await api.post("/api/reviews/scan", {}, { headers });
    setMessage(`Processed ${data.processed} transfers. ` + (data.offline ? "Scoring unavailable. Retry when the ML service is online."
      : data.more ? "More transfers are waiting. Run another scan." : "Scan complete."));
    showNewCases();
  });

  const decide = (row, next, reason) => run(async () => {
    await api.post("/api/reviews/" + row._id + "/decision", { status: next, reason, revision: row.revision }, { headers });
    setMessage("Decision saved. Transfer moved to " + labels[next] + ".");
    reload(status, data.rows.length === 1 && page > 1 ? page - 1 : page);
  });

  const download = () => run(async () => {
    const { data } = await api.get("/api/reviews/feedback", { headers, responseType: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(data);
    link.download = "review-feedback.jsonl";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  if (!token || redirect) return <Navigate to={redirect || "/login"} replace />;
  const counts = data?.counts ?? {};
  const waiting = status === "OPEN" ? data?.waiting : null;
  const total = waiting?.counts[hours] ?? counts[status] ?? 0;
  return (
    <main id="main-content" className="container-responsive min-h-screen py-8 font-geist text-ink">
      <div className="flex items-center justify-between"><Link to="/dashboard" className="text-link">← Dashboard</Link><ThemeToggle /></div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div><p className="section-eyebrow">Operations</p><h1 className="mt-1 text-3xl font-medium">Transfer reviews</h1></div>
        <div className="flex flex-wrap gap-2">
          <button className={button} disabled={busy} onClick={() => { setMessage(""); reload(); }}>Refresh</button>
          <button className={button} disabled={busy || !data} aria-expanded={network}
            onClick={() => showNetwork(value => !value)}>{network ? "Hide network" : "Explore network"}</button>
          <button className={button} disabled={busy || !data} aria-expanded={lab === "stream"}
            onClick={() => showLab(lab === "stream" ? "" : "stream")}>{lab === "stream" ? "Hide payments" : "Live payments"}</button>
          <button className={button} disabled={busy || !data} aria-expanded={lab === "investigation"}
            onClick={() => showLab(lab === "investigation" ? "" : "investigation")}>{lab === "investigation" ? "Hide investigation" : "Investigation lab"}</button>
          <button className={button} disabled={busy || !data} aria-expanded={lab === "activity"}
            onClick={() => showLab(lab === "activity" ? "" : "activity")}>{lab === "activity" ? "Hide activity" : "Activity lab"}</button>
          <button className="btn-primary-sm disabled:opacity-50" disabled={busy || !data} onClick={scan}>Scan up to 25 transfers</button>
        </div>
      </div>
      <p role="status" className="my-3 text-body-sm">{busy ? "Working…" : message || (!data ? "Loading reviews…" : "")}</p>
      {data && <Backlog initial={data.monitoring?.queue} token={token} busy={busy} />}
      {data && lab === "stream" && <PaymentStream token={token} />}
      {data && lab === "investigation" && <InvestigationLab token={token} />}
      {data && lab === "activity" && <ActivityLab token={token} />}
      {data && network && <Network token={token} />}
      {data?.alerts?.length > 0 && <ul role="alert" className="my-4 list-disc rounded-xl bg-link-soft p-5 pl-8 text-body-sm">
        {data.alerts.map(alert => <li key={alert}>{alert}</li>)}
      </ul>}
      {newCases && <p role="status" className="rounded-xl bg-link-soft p-4">New transfers need review.{" "}
        <button disabled={busy} className="text-link underline" onClick={showNewCases}>Show new cases</button>
      </p>}
      {data && <>
        <p className="text-body-sm text-mute">{(counts.NORMAL || 0) + (counts.OPEN || 0) + (counts.CLEARED || 0) + (counts.SUSPICIOUS || 0)} scored · {counts.LIMITED || 0} with insufficient history · {counts.EXCLUDED || 0} excluded</p>
        <section className="feature-card mt-5 overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex flex-wrap gap-2">
              {Object.entries(labels).map(([key, name]) => <button key={key} aria-pressed={status === key}
                disabled={busy} onClick={() => { setMessage(""); reload(key, 1); }}
                className="rounded-lg px-3 py-2 text-body-sm hover:bg-hairline-soft aria-pressed:bg-link-soft aria-pressed:text-link">
                {name} · {counts[key] || 0}</button>)}
            </div>
            <button className={button} disabled={busy || !(counts.CLEARED || counts.SUSPICIOUS)} onClick={download}>Export feedback</button>
          </div>
          {waiting && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline p-4 text-body-sm">
            <label>Time waiting
              <select className="ml-2 rounded-lg border border-hairline bg-transparent p-2" disabled={busy}
                value={hours} onChange={event => { setHours(Number(event.target.value)); reload(status, 1); }}>
                {[0, 24, 72].map(n => <option key={n} value={n}>{n ? n + "+ hours" : "Any age"} ({waiting.counts[n]})</option>)}
              </select>
            </label>
            <label>Sort by
              <select className="ml-2 rounded-lg border border-hairline bg-transparent p-2" disabled={busy}
                value={order} onChange={event => { setOrder(event.target.value); reload(status, 1); }}>
                <option value="newest">Newest transfer</option>
                <option value="oldest">Longest waiting</option>
              </select>
            </label>
            <p className="basis-full text-mute">{total} matching · Waiting since opening or reopening · As of {date(waiting.asOf)}</p>
          </div>}
          {!data.rows.length && <p className="border-t border-hairline p-6 text-mute">{waiting && hours
            ? "No cases on this page match the selected waiting time." : "No cases in this queue."}</p>}
          {data.rows.map(row => <details key={row._id} className="border-t border-hairline">
            <summary className="cursor-pointer p-5 hover:bg-hairline-soft">
              <strong className="tabular-nums">{money(row.amountPaise)}</strong>
              {waiting && row.openedAt && <span className="ml-2 text-body-sm text-link" title={date(row.openedAt)}>
                Waiting {waitingTime(waiting.asOf, row.openedAt)}
              </span>}
              <span className="ml-2 text-body-sm text-mute">…{row._id.slice(-8)} · {date(row.transferredAt)}</span>
            </summary>
            <Case row={row} busy={busy} submit={decide} />
          </details>)}
          {(page > 1 || total > 15) && <div className="flex items-center justify-between p-4">
            <button disabled={busy || page === 1} className={button} onClick={() => reload(status, page-1)}>Previous</button>
            Page {page}
            <button disabled={busy || page*15 >= total} className={button} onClick={() => reload(status, page+1)}>Next</button>
          </div>}
        </section>
        <Inference stats={data.inference} metrics={data.metrics} />
        <Monitoring state={data.monitoring} />
        <ScreeningReport state={data.monitoring} />
        <AssistantUsage stats={data.assistant} />
        <Benchmark metrics={data.metrics} />
      </>}
    </main>
  );
}
