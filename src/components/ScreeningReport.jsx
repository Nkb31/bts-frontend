import { useState } from "react";

const money = value => (value / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const ratio = (n, total) => total ? (100 * n / total).toFixed(1) + "%" : "—";
const metrics = { count: "Transfers", amount: "Transfer value", flagged: "Alerts", scored: "Scored" };
const format = (metric, value) => metric === "amount" ? money(value) : value.toLocaleString("en-IN");

export default function ScreeningReport({ state }) {
  const [days, setDays] = useState(7);
  const [model, setModel] = useState("");
  const [metric, setMetric] = useState("count");
  const [selected, select] = useState("");
  const report = state?.warehouse;
  if (!report) return <p className="mt-4 text-body-sm text-mute">{state?.warehouseError
    ? "Reporting failed. Retry the scan." : "Run a scan to build the screening report."}</p>;
  const { daily, end, rejected } = report;
  const dates = Array.from({ length: days }, (_, i) =>
    new Date(Date.parse(end) - (days - 1 - i) * 86400000).toISOString().slice(0, 10));
  const rows = daily.filter(row => row.date >= dates[0] && (!model || row.version === model));
  const versions = [...new Set(daily.map(row => row.version).filter(Boolean))];
  const sum = key => rows.reduce((n, row) => n + row[key], 0);
  const series = dates.map(date => rows.reduce((n, row) => row.date === date ? n + row[metric] : n, 0));
  const peak = Math.max(1, ...series);
  const chosen = dates.includes(selected) ? dates.indexOf(selected) : series.indexOf(Math.max(...series));
  const stats = [
    ["Transfer value", money(sum("amount"))], ["Scored", sum("scored") + " of " + sum("count")],
    ["Alert rate", ratio(sum("flagged"), sum("scored"))], ["Model disagreement", ratio(sum("disagreements"), sum("compared"))],
  ];
  return <section className="feature-card mt-6 rounded-2xl p-5 text-body-sm" aria-label="Screening report">
    <h2 className="text-heading-lg font-medium">Screening report</h2>
    <p className="mt-1 text-mute">Completed transfers · Snapshot {new Date(report.asOf).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</p>
    {state.warehouseError && <p role="alert">Latest refresh failed. Showing the previous snapshot.</p>}
    <div className="my-4 flex flex-wrap gap-3">
      <select className="text-input min-w-0 max-w-full" aria-label="Reporting window" value={days}
        onChange={e => { setDays(Number(e.target.value)); select(""); }}>
        <option value="7">Last 7 days</option><option value="30">Last 30 days</option>
      </select>
      <select className="text-input min-w-0 max-w-full" aria-label="Model version" value={model}
        onChange={e => { setModel(e.target.value); select(""); }}>
        <option value="">All transfers</option>
        {versions.map(v => <option key={v} value={v}>Model {v}</option>)}
      </select>
      <select className="text-input min-w-0 max-w-full" aria-label="Chart metric" value={metric}
        onChange={e => { setMetric(e.target.value); select(""); }}>
        {Object.entries(metrics).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </div>
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">{stats.map(([name, value]) =>
      <div className="min-w-0" key={name}><dt className="text-mute">{name}</dt>
        <dd className="break-words font-medium tabular-nums">{value}</dd></div>)}</dl>
    <p className="mt-5 font-medium" aria-live="polite">{metrics[metric]} · {dates[chosen]} · {format(metric, series[chosen])}</p>
    <div className="mt-2 flex h-28 items-end gap-0.5 border-b border-hairline" role="group" aria-label="Daily results">
      {series.map((v,i) => <button key={dates[i]} className="flex h-full min-w-0 flex-1 items-end justify-center hover:bg-link-soft"
        aria-pressed={i === chosen} aria-label={dates[i] + " " + format(metric, v)} onClick={() => select(dates[i])}>
        <span className={"block w-full max-w-12 rounded-t-sm bg-link " + (i === chosen ? "" : "opacity-50")}
          style={{ height: v ? Math.max(2, v / peak * 100) + "%" : "0" }} />
      </button>)}
    </div>
    <div className="flex justify-between text-mute"><span>{dates[0]}</span><span>{end}</span></div>
    <p className="mt-4">{sum("open")} open · {sum("cleared")} cleared · {sum("suspicious")} suspicious</p>
    {!model && <p>{sum("waiting")} awaiting screening · {sum("limited")} with limited history · {sum("excluded")} excluded</p>}
    <p className="text-mute">Disagreement compares {sum("compared")} transfers scored by both models. Decisions are reviewer opinions.</p>
    <details className="mt-3 border-t border-hairline pt-3">
      <summary className="cursor-pointer text-link">Data quality · {report.accepted} of {report.extracted} accepted across 30 days</summary>
      <p className="mt-2">Excluded from reporting · {rejected.amount} invalid amounts, {rejected.features} invalid feature records, {rejected.mismatch} inconsistent reviews.</p>
      <p>Feature schema · {report.featureVersion}. Run a scan to refresh after decisions.</p>
    </details>
  </section>;
}
