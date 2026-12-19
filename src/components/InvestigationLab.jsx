import { useState } from "react";
import api from "../services/api";

const scenarios = {
  ordinary: "Ordinary activity",
  loop: "Circular transfers",
  burst: "Rapid outgoing payments",
  collection: "Multiple senders to one account",
};
const percent = n => (n * 100).toFixed(1) + "%";
const amount = paise => (paise / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const score = n => Number(n.toPrecision(4)).toString();
const alias = index => String.fromCharCode(65 + index);
const eventText = ([from, to, paise, minute]) =>
  "+" + minute + " min · " + alias(from) + " → " + alias(to) + " · " + amount(paise);

function download(report) {
  const lines = [
    "# BTS investigation lab",
    "",
    "Synthetic transfers only. The scores are experimental and cannot establish fraud.",
    "",
    scenarios[report.scenario] + " · Seed " + report.seed + " · " + report.version,
    "",
    "## Scenario results",
    "Each model was rescored after removing one transfer at a time. The example below shows the largest absolute change for each model. This measures sensitivity and cannot establish causation.",
    ...report.models.flatMap(m => [
      "", "### " + m.name + (m.flagged ? " · Flagged" : " · Below threshold"),
      "Score " + score(m.score) + " · Threshold " + score(m.threshold),
      "Score without transfer " + m.event + " · " + score(m.without),
      eventText(report.events[m.event - 1]),
    ]),
    "", "## Held-out simulations",
    "Evaluated on " + report.testSize + " generated scenarios, half ordinary. Thresholds use the 95th percentile of ordinary validation scores.",
    ...report.models.map(m => "- " + m.name + " · Precision " + percent(m.precision) +
      " · Recall " + percent(m.recall) + " · F1 " + percent(m.f1) + " · False alerts " + m.falseAlerts),
    "", "## Transfer sequence",
    ...report.events.map((event, i) => (i + 1) + ". " + eventText(event)),
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "bts-simulation-" + report.scenario + "-" + report.seed + ".md";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Results({ report }) {
  const [index, select] = useState(0);
  const current = report.models[index];
  const peak = Math.max(...report.events.map(event => event[2]));
  return <div className="mt-6 border-t border-hairline pt-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-medium">{scenarios[report.scenario]} · Seed {report.seed} · {report.version}</h3>
      <button className="btn-ghost-sm" onClick={() => download(report)}>Download report</button>
    </div>
    <p className="mt-2 text-mute">Select a model to inspect its result. Each model uses its own score scale and threshold.</p>
    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {report.models.map((m,i) => <button className="rounded-xl border border-hairline p-3 text-left aria-pressed:border-link aria-pressed:bg-link-soft"
        key={m.name} aria-pressed={index === i} onClick={() => select(i)}>
        <span className="block font-medium">{m.name}</span>
        <span className="block my-1">{m.flagged ? "Flagged" : "Below threshold"}</span>
        <span className="text-mute tabular-nums">Score {score(m.score)} · Cutoff {score(m.threshold)}</span>
      </button>)}
    </div>
    <div className="mt-5 grid min-w-0 gap-6 lg:grid-cols-2">
      <div className="min-w-0">
        <h3 className="font-medium">Transfer sequence · INR</h3>
        <p className="mb-2 text-mute">Elapsed minutes from the start. Bar length represents amount.</p>
        <ol className="space-y-1 text-xs tabular-nums">
          {report.events.map(([from,to,value,minute], i) =>
            <li key={i} className={"flex flex-wrap items-center gap-2 rounded-md px-1 py-1 " + (i + 1 === current.event ? "bg-link-soft font-bold text-link" : "")}>
              <span className="w-5">{i+1}</span><span className="w-14">+{minute}m</span>
              <span>{alias(from)} → {alias(to)}</span>
              <span className="h-1.5 min-w-4 flex-1 rounded bg-hairline-soft">
                <span className="block h-full rounded bg-link" style={{ width: Math.max(2, 100 * value / peak) + "%" }} />
              </span>
              <span>{amount(value)}</span>
            </li>)}
        </ol>
      </div>
      <div className="min-w-0">
        <div className="rounded-xl bg-link-soft p-4" aria-live="polite">
          <h3 className="font-medium">{current.name} · Transfer {current.event}</h3>
          <p className="mt-1">{eventText(report.events[current.event - 1])}</p>
          <p className="mt-3">Removing this transfer changes the score from {score(current.score)} to {score(current.without)}.
            {" "}{(current.without > current.threshold) !== current.flagged ? "That changes the result." : "The result stays the same."}</p>
          <p className="mt-2 text-mute">This was the largest absolute score change when removing one transfer at a time. It cannot establish cause.</p>
        </div>
        <h3 className="mt-6 font-medium">Model comparison</h3>
        <p className="mb-3 text-mute">{report.testSize} held-out simulations, including {report.testSize / 2} ordinary scenarios.</p>
        <div className="space-y-3">
          {report.models.map(m => <div key={m.name}>
            <div className="flex justify-between gap-2"><span>{m.name}</span><strong>F1 {percent(m.f1)}</strong></div>
            <div className="my-1 h-1.5 rounded-full bg-hairline-soft"><div className="h-full rounded-full bg-link" style={{ width: m.f1 * 100 + "%" }} /></div>
            <p className="text-mute">Precision {percent(m.precision)} · Recall {percent(m.recall)} · {m.falseAlerts} false alerts</p>
          </div>)}
        </div>
      </div>
    </div>
  </div>;
}

export default function InvestigationLab({ token }) {
  const [scenario, setScenario] = useState("loop");
  const [seed, setSeed] = useState("42");
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(event) {
    event.preventDefault();
    setBusy(true);
    setReport(null);
    setError("");
    try {
      const result = await api.post("/api/reviews/lab", { scenario, seed: Number(seed) },
        { headers: { Authorization: "Bearer " + token }, timeout: 8000 });
      setReport(result.data);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn’t run this scenario. Try again.");
    } finally { setBusy(false); }
  }
  return <section aria-label="Investigation lab" className="feature-card my-5 rounded-2xl p-4 text-body-sm sm:p-6">
    <h2 className="text-heading-lg font-medium">Investigation lab</h2>
    <p className="mt-1 text-mute">Compare four models on 16 generated transfers. No real accounts are used. These scores cannot establish fraud.</p>
    <form onSubmit={run} className="mt-4 flex flex-wrap items-end gap-3">
      <label className="min-w-0">Scenario<select className="text-input mt-1 block w-full" value={scenario} disabled={busy}
        onChange={e => { setScenario(e.target.value); setReport(null); }}>
        {Object.entries(scenarios).map(([key,name]) => <option key={key} value={key}>{name}</option>)}
      </select></label>
      <label>Seed<input className="text-input mt-1 block w-28" type="number" required min="0" max="99999" step="1"
        value={seed} disabled={busy} onChange={e => { setSeed(e.target.value); setReport(null); }} /></label>
      <button className="btn-primary-sm" disabled={busy}>{busy ? "Simulating…" : "Run simulation"}</button>
    </form>
    <p className="mt-2 text-mute">Reuse a seed to reproduce a sequence, or change it to generate another example.</p>
    {error && <p role="alert">{error}</p>}
    {report && <Results report={report} />}
  </section>;
}
