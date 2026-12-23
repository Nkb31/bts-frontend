import WorkspaceHeader from "../components/WorkspaceHeader";
import { FiInbox, FiActivity, FiShare2, FiSliders, FiBarChart2, FiRefreshCw, FiChevronDown, FiDownload, FiClock } from "react-icons/fi";
import ScreeningReport from "../components/ScreeningReport";
import Network from "../components/Network";
import InvestigationLab from "../components/InvestigationLab";
import ActivityLab from "../components/ActivityLab";
import PaymentStream from "../components/PaymentStream";
import { listen } from "../services/live";
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import api from "../services/api";

const tools = [
  ["Case queue", FiInbox], ["Live payments", FiActivity], ["Network", FiShare2],
  ["Labs", FiSliders], ["Reports", FiBarChart2],
];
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

function Case({ row, submit, busy, reason, setReason }) {
  const [decision, setDecision] = useState("");
  return (
    <div className="case-review border-t border-hairline p-5">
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
          disabled={busy} onChange={e => { setReason(e.target.value); setDecision(""); }} placeholder="Record the evidence for this decision" />
      </label>
      {decision ? (
        <div className="case-confirm">
          <p role="status">Move transfer …{row._id.slice(-8)} to <strong>{labels[decision]}</strong> with this reason?</p>
          <button className={button} disabled={busy} onClick={() => setDecision("")}>Cancel</button>
          <button className="btn-primary-sm" disabled={busy} onClick={() => submit(row, decision, reason)}>Confirm decision</button>
        </div>
      ) : <div className="mt-3 flex flex-wrap gap-3">
        {(row.status === "OPEN" ? ["CLEARED", "SUSPICIOUS"] : ["OPEN"]).map(status =>
          <button key={status} disabled={busy || !reason.trim()} className={status === "SUSPICIOUS" ? button : "btn-primary-sm disabled:opacity-50"}
            onClick={() => setDecision(status)}>{{ OPEN: "Reopen", CLEARED: "Mark cleared", SUSPICIOUS: "Mark suspicious" }[status]}</button>)}
      </div>}
    </div>
  );
}

function waitingTime(asOf, openedAt) {
  const hours = Math.floor((new Date(asOf) - new Date(openedAt)) / 3600000);
  return hours >= 1 ? hours + "h" : "under 1h";
}

export default function Reviews() {
  const token = localStorage.getItem("token");
  const [data, setData] = useState(null);
  // Keep notes local to this page and the version of the case being reviewed.
  const [drafts, setDrafts] = useState({});
  function saveDraft(row, reason) {
    setDrafts(previous => ({ ...previous, [row._id]: { revision: row.revision, reason } }));
  }
  const [status, setStatus] = useState("OPEN");
  const [hours, setHours] = useState(0);
  const [order, setOrder] = useState("newest");
  const [page, setPage] = useState(1);
  const [newCases, setNewCases] = useState(false);
  const [tool, setTool] = useState("Case queue");
  const [lab, showLab] = useState("investigation");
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
    setTool("Case queue");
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
    saveDraft(row, "");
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
    <main className="workspace tools-page reviews-page container-responsive min-h-screen space-y-6 pb-10 text-ink">
      <WorkspaceHeader reviewer={Boolean(data)} title="Transfer reviews" label="Reviewer tools" selection={tool}
        tools={data ? tools : null} onSelect={setTool} busy={busy} />
      {(!data || busy || message) && <div className="review-message">
        <p role="status">{busy ? "Working…" : message || "Loading reviews…"}</p>
        {!data && message && <button className={button} onClick={() => { setMessage(""); reload(); }}>Retry</button>}
      </div>}
      {!data && !message && <div className="account-skeleton" aria-hidden="true" />}
      {data?.alerts?.length > 0 && <ul role="alert" className="my-4 list-disc rounded-xl bg-link-soft p-5 pl-8 text-body-sm">
        {data.alerts.map(alert => <li key={alert}>{alert}</li>)}
      </ul>}
      {newCases && <p role="status" className="rounded-xl bg-link-soft p-4">New transfers need review.{" "}
        <button disabled={busy} className="text-link underline" onClick={showNewCases}>Show new cases</button>
      </p>}
      {data && <>
        {tool === "Live payments" && <PaymentStream token={token} />}
        {tool === "Network" && <Network token={token} />}
        {tool === "Labs" && <section>
          <div role="group" aria-label="Select lab" className="review-labs">
            <button aria-pressed={lab === "investigation"} onClick={() => showLab("investigation")}>Investigation lab</button>
            <button aria-pressed={lab === "activity"} onClick={() => showLab("activity")}>Activity lab</button>
          </div>
          {lab === "investigation" ? <InvestigationLab token={token} /> : <ActivityLab token={token} />}
        </section>}
        <div hidden={tool !== "Case queue"} className="review-queue">
          <div className="review-toolbar">
            <h2>Case queue</h2>
            <button className={button} disabled={busy} onClick={() => { setMessage(""); reload(); }}><FiRefreshCw />Refresh</button>
            <button className="btn-primary-sm" disabled={busy} onClick={scan}>Scan up to 25 transfers</button>
          </div>
          <p className="text-body-sm text-mute">{(counts.NORMAL || 0) + (counts.OPEN || 0) + (counts.CLEARED || 0) + (counts.SUSPICIOUS || 0)} scored · {counts.LIMITED || 0} with insufficient history · {counts.EXCLUDED || 0} excluded</p>
        <section className="queue-list feature-card mt-5 overflow-hidden rounded-2xl">
          <div className="queue-filters" role="group" aria-label="Case status">
              {Object.entries(labels).map(([key, name]) => <button key={key} aria-pressed={status === key}
                disabled={busy} onClick={() => { setMessage(""); reload(key, 1); }}
                data-status={key}>
                <span>{name}</span><strong>{counts[key] || 0}</strong>
              </button>)}
          </div>
          {waiting && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline p-4 text-body-sm">
            <label>Time waiting
              <select className="queue-select" disabled={busy}
                value={hours} onChange={event => { setHours(Number(event.target.value)); reload(status, 1); }}>
                {[0, 24, 72].map(n => <option key={n} value={n}>{n ? n + "+ hours" : "Any age"} ({waiting.counts[n]})</option>)}
              </select>
            </label>
            <label>Sort by
              <select className="queue-select" disabled={busy}
                value={order} onChange={event => { setOrder(event.target.value); reload(status, 1); }}>
                <option value="newest">Newest transfer</option>
                <option value="oldest">Longest waiting</option>
              </select>
            </label>
            <p className="basis-full text-mute">{total} matching · Waiting since opening or reopening · As of {date(waiting.asOf)}</p>
          </div>}
          {!data.rows.length && <div className="queue-empty">
            <FiInbox aria-hidden="true" />
            <p>{waiting && hours ? "No cases match this waiting time." : "No cases in this queue."}</p>
            {waiting && hours > 0 && <button disabled={busy} onClick={showNewCases}>Show all open cases</button>}
          </div>}
          {data.rows.map(row => <details key={row._id} className="border-t border-hairline">
            <summary className="case-summary">
              <strong>{money(row.amountPaise)}</strong>
              <span>…{row._id.slice(-8)} · {date(row.transferredAt)}</span>
              {waiting && row.openedAt && <span className="case-age" title={date(row.openedAt)}>
                <FiClock aria-hidden="true" /> Waiting {waitingTime(waiting.asOf, row.openedAt)}
              </span>}
              <FiChevronDown aria-hidden="true" />
            </summary>
            <Case row={row} busy={busy} submit={decide}
              reason={drafts[row._id]?.revision === row.revision ? drafts[row._id]?.reason ?? "" : ""}
              setReason={text => saveDraft(row, text)} />
          </details>)}
          {(page > 1 || total > 15) && <div className="flex items-center justify-between p-4">
            <button disabled={busy || page === 1} className={button} onClick={() => reload(status, page-1)}>Previous</button>
            Page {page}
            <button disabled={busy || page*15 >= total} className={button} onClick={() => reload(status, page+1)}>Next</button>
          </div>}
        </section>
        <div className="review-toolbar review-export">
          <button className={button} disabled={busy || !(counts.CLEARED || counts.SUSPICIOUS)} onClick={download}>
            <FiDownload />Export feedback
          </button>
          <Backlog initial={data.monitoring?.queue} token={token} busy={busy} />
        </div>
        </div>
        {tool === "Reports" && <div className="review-reports">
        <button className={button} disabled={busy} onClick={() => { setMessage(""); reload(); }}>Refresh reports</button>
        <Inference stats={data.inference} metrics={data.metrics} />
        <Monitoring state={data.monitoring} />
        <ScreeningReport state={data.monitoring} />
        <AssistantUsage stats={data.assistant} />
        <Benchmark metrics={data.metrics} />
        </div>}
      </>}
    </main>
  );
}
