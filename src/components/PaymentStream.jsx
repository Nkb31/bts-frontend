import { useEffect, useState } from "react";
import api from "../services/api";

const path = "/api/reviews/stream";
const time = value => new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const money = value => {
  const n = BigInt(value);
  return "₹" + (n / 100n).toLocaleString("en-IN") + "." + String(n % 100n).padStart(2, "0");
};

function totals(rows) {
  return rows.reduce((sum, row) => ({
    payments: sum.payments + row.payments,
    transfers: sum.transfers + row.transfers,
    value: sum.value + BigInt(row.value),
    flagged: sum.flagged + row.flagged,
  }), { payments: 0, transfers: 0, value: 0n, flagged: 0 });
}

function Activity({ series }) {
  const [metric, choose] = useState("payments");
  const [index, select] = useState(11);
  const buckets = Array.from({ length: 12 }, (_, i) => {
    const rows = series.slice(i * 5, i * 5 + 5);
    return { ...totals(rows), label: time(rows[0].time) + "–" + time(rows[4].time) };
  });
  const max = Math.max(1, ...buckets.map(row => Number(row[metric])));
  const current = buckets[index];
  return <div className="stream-chart my-5 border-y border-hairline py-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-medium">Five-minute intervals</h3>
      <select aria-label="Chart metric" className="rounded-lg border border-hairline bg-transparent p-2"
        value={metric} onChange={event => choose(event.target.value)}>
        <option value="payments">Payments</option>
        <option value="value">Transfer value</option>
        <option value="flagged">Model flags</option>
      </select>
    </div>
    <div className="mt-3 grid h-28 grid-cols-12 gap-1">
      {buckets.map((row, i) => <button key={i} aria-pressed={i === index}
        aria-label={row.label + ", " + (metric === "value" ? money(row.value) : row[metric])}
        onClick={() => select(i)} className="flex items-end rounded-sm bg-link-soft hover:outline aria-pressed:outline text-link">
        <span className="block w-full rounded-sm bg-link" style={{ height: Number(row[metric]) / max * 100 + "%", minHeight: row[metric] ? 3 : 0 }} />
      </button>)}
    </div>
    <div className="mt-2 flex justify-between text-mute"><span>{time(series[0].time)}</span><span>Now</span></div>
    <p aria-live="polite" className="mt-2 break-words tabular-nums">{current.label} · {current.payments} payments · {money(current.value)} transferred · {current.flagged} flags</p>
  </div>;
}

const signals = { funding: "Funding", excluded: "Internal", limited: "Limited history", flagged: "Model flag", normal: "Normal" };

const percent = value => (value * 100).toFixed(1) + "%";

function Coverage({ report, versions = [] }) {
  const { hour, recent, previous, comparison, minimum } = report;
  const messages = {
    versions: "Comparison paused because scores span multiple model versions or lack a version.",
    incomplete: "Comparison paused until outstanding scores are resolved. Check retries and failed events.",
    insufficient: "Comparison needs at least " + minimum + " scored transfers in each period.",
    higher: "The recent flag rate is higher. Review the flagged transfers for changes in activity.",
    lower: "The recent flag rate is lower. Check for changes in traffic or model versions.",
    overlap: "The ranges overlap. There is no clear change in flag rate.",
  };
  return <section className="mb-5 border-b border-hairline pb-4" aria-label="Screening coverage">
    <h3 className="font-medium">Screening coverage · Last 60 minutes</h3>
    <p className="mt-1 text-mute tabular-nums">{hour.scored} scored · {hour.limited} with limited history · {hour.excluded} excluded · {hour.unresolved} unresolved</p>
    <dl className="my-3 grid gap-3 sm:grid-cols-2">
      {[["Last 15 minutes", recent], ["Previous 45 minutes", previous]].map(([label, row]) =>
        <div key={label}>
          <dt className="text-mute">{label}</dt>
          <dd className="tabular-nums">{row.scored ? <>
            <strong className="text-lg">{percent(row.rate)}</strong> flagged ({row.flagged} of {row.scored})
            <span className="block text-mute">95% interval {row.bounds.map(percent).join(" – ")}</span>
          </> : "No scored transfers"}</dd>
        </div>)}
    </dl>
    <p>{messages[comparison]}</p>
    {versions.length > 0 && <ul className="mt-3 divide-y divide-hairline">
      {versions.map(row => <li key={row._id ?? ""} className="flex flex-wrap justify-between gap-2 py-2">
        <span className="break-all">Model {row._id ?? "version unknown"}</span>
        <span className="tabular-nums">{row.flagged} of {row.scored} flagged · {percent(row.flagged / row.scored)}</span>
      </li>)}
    </ul>}
    <details className="mt-2 text-mute">
      <summary className="cursor-pointer text-link">How to read flag rates</summary>
      <p className="mt-2">Only ledger-verified transfers with model scores count toward the rate. Flags include cases later cleared. The 95% Wilson intervals show uncertainty from sample size. Period totals include all versions. Comparisons require one known version and can reflect repeat senders or changing traffic. They cannot establish fraud or model accuracy.</p>
    </details>
  </section>;
}

function downloadReport(data) {
  const { now, mode, series, coverage, versions, counts, failures, oldestSeconds } = data;
  const file = new Blob([JSON.stringify({ now, mode, series, coverage, versions, counts, failures, oldestSeconds }, null, 2)],
    { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "screening-" + new Date(now).getTime() + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export default function PaymentStream({ token }) {
  const [data, update] = useState(null);
  const [error, warn] = useState(false);
  const [busy, queue] = useState("");
  const [message, notify] = useState("");
  const [failure, filter] = useState("");
  const [page, go] = useState(1);
  useEffect(() => {
    if (busy) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer;
    async function poll() {
      try {
        if (!document.hidden) {
          const result = await api.get(path, { params: { page, failure }, headers: { Authorization: "Bearer " + token }, signal, timeout: 6000 });
          if (!signal.aborted) { update(result.data); warn(false); }
        }
      } catch {
        if (!signal.aborted) warn(true);
      } finally {
        if (!signal.aborted) timer = setTimeout(poll, 5000);
      }
    }
    poll();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [token, busy, page, failure]);

  async function replay({ _id, revision, items }) {
    queue(_id);
    notify("");
    try {
      await api.post(items ? path + "/recover" : path + "/" + _id + "/replay", items ? { items } : { revision },
        { headers: { Authorization: "Bearer " + token }, timeout: 6000 });
      notify(items ? "Queued scoring retries for " + items.length + " events." : "Replay queued for …" + _id.slice(-8) + ".");
      if (items) go(1);
    } catch (err) {
      notify(err.response?.status === 409 ? "This event has already changed. Refreshing." : "Could not confirm replay. Check the refreshed list.");
    } finally { queue(""); }
  }

  if (!data) return <p role="status">{error ? "Live payments unavailable. Retrying…" : "Loading payments…"}</p>;
  const total = totals(data.series);
  const loading = (data.page ?? 1) !== page || (data.failure ?? "") !== failure;
  const count = failure ? data.failures?.[failure] ?? 0 : data.counts.failed || 0;
  const items = data.failed.filter(row => row.reason === "Scoring unavailable")
    .map(row => ({ id: row._id, revision: row.revision }));
  return <section className="stream-panel feature-card mt-5 text-body-sm" aria-label="Live payments">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-heading-lg">Live payments</h2>
      <button className="btn-ghost-sm" onClick={() => downloadReport(data)}>Download aggregate JSON</button>
      <span className="text-mute">{data.mode} · Updated {new Date(data.now).toLocaleTimeString()}</span>
    </div>
    {error && <p role="alert">Refresh failed. Showing the previous snapshot while reconnecting.</p>}
    <p className="mt-2 text-mute">Last 60 minutes by posting time. Ledger checks run before counting. Flags can arrive later as scoring completes.</p>
    <dl className="stream-metrics mt-4 grid grid-cols-2 md:grid-cols-4">
      {[[ "Transferred", money(total.value)], ["Transfers", total.transfers], ["Funding payments", total.payments - total.transfers],
        ["Model flags", total.flagged], ["In progress", data.outstanding], ["Oldest waiting", data.oldestSeconds + "s"],
        ["Retrying", data.counts.retry || 0], ["Ledger mismatches", data.mismatches]].map(([label, value]) =>
        <div key={label}><dt className="text-mute">{label}</dt><dd className="break-words text-lg font-medium tabular-nums">{value}</dd></div>)}
    </dl>
    <Activity series={data.series} />
    {data.coverage && <Coverage report={data.coverage} versions={data.versions} />}
    <div className="my-3 flex flex-wrap items-center gap-2">
      <select aria-label="Failure reason" className="max-w-full rounded-lg border border-hairline bg-transparent p-2"
        disabled={!!busy} value={failure} onChange={event => { filter(event.target.value); go(1); }}>
        <option value="">All failures ({data.counts.failed || 0})</option>
        {Object.entries(data.failures ?? {}).map(([reason, n]) =>
          <option key={reason} value={reason}>{reason} ({n})</option>)}
      </select>
      {(page > 1 || count > 25) && <>
        <button className="btn-ghost-sm" disabled={!!busy || page === 1} onClick={() => go(page - 1)}>Previous</button>
        <span>Page {page}</span>
        <button className="btn-ghost-sm" disabled={!!busy || loading || page * 25 >= count} onClick={() => go(page + 1)}>Next</button>
      </>}
      {!loading && items.length > 0 && <button className="btn-ghost-sm" disabled={!!busy || error}
        onClick={() => replay({ _id: "batch", items })}>Retry scoring on this page ({items.length})</button>}
    </div>
    <p className="text-mute">Replay checks the ledger again and keeps existing decisions. It never moves funds or sends receipts. Each request is audited.</p>
    <p role="status" className="text-link">{message}</p>
    {loading && <p role="status">{error ? "Could not load this page. Retrying…" : "Loading failures…"}</p>}
    {[[ "Failed events (" + count + ")", loading ? [] : data.failed], ["Latest completed events", data.recent]].map(([label, rows], index) =>
      loading && index === 0 ? null :
      <div key={label} className="mt-4">
        <h3 className="font-medium">{label}</h3>
        {!rows.length && <p className="text-mute">No events</p>}
        {rows.map(row => <div key={row._id} className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline py-2">
          <div><p>{row.reason ? row.reason + " · Attempts " + row.attempts : money(row.amountPaise) + " · " + signals[row.signal]}</p>
            <p className="text-mute">…{row._id.slice(-8)} · Posted {new Date(row.posted).toLocaleString("en-IN")}</p></div>
          <button className="btn-ghost-sm disabled:opacity-50" disabled={!!busy || error} onClick={() => replay(row)}
            aria-label={"Replay event ending " + row._id.slice(-8)}>{busy === row._id ? "Queuing…" : "Replay"}</button>
        </div>)}
      </div>)}
  </section>;
}
