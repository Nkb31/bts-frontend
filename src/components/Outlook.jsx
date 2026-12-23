import { useState } from "react";

const money = value => (value / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const names = { outgoing: "Outgoing", incoming: "Incoming", net: "Net flow" };
const label = month => new Date(month + "-01T00:00Z").toLocaleDateString("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });

function Range({ name, value, actual }) {
  const width = value.high - value.low;
  const marker = width > 0 ? Math.min(100, Math.max(0, (value.estimate - value.low) / width * 100)) : 50;
  const exceeded = name !== "net" && actual > value.estimate;
  return <div className="min-w-0 border-l-2 border-link pl-3">
    <h3 className="font-medium">{names[name]}</h3>
    <p className="mt-1 text-lg font-medium tabular-nums">{money(value.estimate)}</p>
    <div className="forecast-band" aria-hidden="true"><span style={{ left: marker + "%" }} /></div>
    <p className="flex flex-wrap justify-between gap-1"><span>Low {money(value.low)}</span><span>High {money(value.high)}</span></p>
    <p className="mt-1 text-mute">{(100 * value.coverage).toFixed(1)}% coverage in testing</p>
    {exceeded && <p className="mt-2">Already at {money(actual)}, above the {actual > value.high ? "upper estimate" : "forecast"}.</p>}
  </div>;
}

function Scenario({ row, previous }) {
  const categories = Object.entries(row.categories).sort((a,b) => b[1] - a[1]);
  const [name, setName] = useState(categories[0]?.[0]);
  const [percent, adjust] = useState(10);
  if (!categories.length) return <p className="mt-3 text-mute">No spending to compare in this month.</p>;
  const base = row.categories[name];
  const change = Math.round(base * percent / 100);
  const earlier = previous?.categories[name] || 0;
  const increase = previous ? base - earlier : 0;
  return <div className="mt-3 space-y-3">
    <p>{categories[0][0]} was the largest category at {money(categories[0][1])} ({Math.round(100 * categories[0][1] / row.outgoing)}% of spending).</p>
    <label className="block">Explore a lower category total
      <select className="text-input mt-1 w-full" value={name} onChange={e => setName(e.target.value)}>
        {categories.map(([category, value]) => <option key={category} value={category}>{category} · {money(value)}</option>)}
      </select>
    </label>
    {previous && <p className="text-mute">{name} spending {base === earlier ? "was unchanged" :
      "was " + money(Math.abs(base - earlier)) + (base > earlier ? " higher" : " lower")} than in {label(previous.month)}.</p>}
    {increase > 0 && earlier > 0 && <p>Review the {money(increase)} increase in {name} for one-time purchases before updating your monthly budget.</p>}
    <label className="block">Reduce by {percent}%
      <input type="range" className="mt-2 w-full accent-link" value={percent} min="0" max="50" step="5"
        onChange={e => adjust(Number(e.target.value))} />
    </label>
    <p className="rounded-lg bg-link-soft p-3" aria-live="polite">With {money(change)} less in {name}, net flow would be {money(row.incoming - row.outgoing + change)}. This example leaves your budget unchanged.</p>
  </div>;
}

export default function Outlook({ data }) {
  const [selected, select] = useState(null);
  const { history, ranges, pattern, budget } = data;
  if (!history?.length) return null;
  if (!history.some(m => m.outgoing || m.incoming)) return <section className="feature-card rounded-2xl p-5 text-body-sm">
    <h2 className="text-heading-lg font-medium">Cash flow outlook</h2>
    <p className="mt-2 text-mute">Your chart will appear after a completed month with external transfers. Forecast ranges need five months of outgoing activity.</p>
  </section>;
  const index = Math.min(selected ?? history.length - 1, history.length - 1);
  const row = history[index];
  const peak = Math.max(1, ...history.flatMap(m => [m.incoming, m.outgoing]));
  const room = budget && data.forecast != null ? budget.limit - Math.max(data.forecast, data.spent) : null;
  return <section aria-label="Cash flow outlook" className="feature-card min-w-0 rounded-2xl p-5 text-body-sm sm:p-6">
    <h2 className="text-heading-lg font-medium">Cash flow outlook</h2>
    {ranges ? <>
      <p className="mt-2 text-mute">Full-month estimates based on the previous five months. Prediction ranges target 90% coverage. Results below are from 600 simulations. Actual outcomes may differ.</p>
      <p className="mt-2">Outgoing estimate · {data.method}{ranges.incoming && " · Incoming estimate uses the five-month average."}</p>
      <div className="my-4 grid gap-4 sm:grid-cols-3">
        {Object.keys(names).map(name => ranges[name] && <Range key={name} name={name} value={ranges[name]}
          actual={name === "outgoing" ? data.spent : data.received} />)}
      </div>
      {!ranges.net && <p>Incoming and net estimates need incoming transfers in all five months.</p>}
      {ranges.net && (data.spent > ranges.outgoing.estimate || data.received > ranges.incoming.estimate) &&
        <p className="mt-2">Activity has passed an estimate. Net flow so far is {money(data.received - data.spent)}.</p>}
    </> : <p className="mt-2 text-mute">Ranges need five complete months of outgoing activity and the updated local forecasting model.</p>}
    {room !== null && room < 0 && budget.remaining >= 0 && <p className="mt-3">Estimated spending exceeds your budget by {money(-room)}. Check upcoming payments against the {money(budget.remaining)} still available.</p>}
    <div className="mt-5 grid min-w-0 gap-6 border-t border-hairline pt-5 md:grid-cols-2">
      <div className="min-w-0">
        <h3 className="font-medium">Completed months{pattern && " · " + pattern + " spending"}</h3>
        <p className="mt-1 text-mute">Select a month. Incoming and outgoing exclude funding and transfers between your accounts.</p>
        <div className="outlook-months mt-4 grid gap-1" style={{ gridTemplateColumns: "repeat(" + history.length + ", minmax(0, 1fr))" }}>
          {history.map((m,i) => <button key={m.month} aria-pressed={index === i} onClick={() => select(i)}
            aria-label={label(m.month) + ", incoming " + money(m.incoming) + ", outgoing " + money(m.outgoing)}
            className="rounded-lg py-2 text-xs aria-pressed:bg-link-soft aria-pressed:text-link">
            <span className="flex h-32 items-end justify-center gap-1 border-b border-hairline">
              <span className="w-1/4 max-w-5 rounded-t bg-cyan-500" style={{ height: m.incoming / peak * 100 + "%" }} />
              <span className="w-1/4 max-w-5 rounded-t bg-amber-500" style={{ height: m.outgoing / peak * 100 + "%" }} />
            </span>
            <span className="mt-2 block">{label(m.month).split(" ")[0]}</span>
          </button>)}
        </div>
        <div className="mt-4 space-y-1 tabular-nums" aria-live="polite">
          <p><span className="mr-2 inline-block size-2 rounded-full bg-cyan-500" />Incoming · {money(row.incoming)}</p>
          <p><span className="mr-2 inline-block size-2 rounded-full bg-amber-500" />Outgoing · {money(row.outgoing)}</p>
          <p>Net flow · {money(row.incoming - row.outgoing)}</p>
        </div>
      </div>
      <div className="min-w-0">
        <h3 className="font-medium">Spending scenario · {label(row.month)}</h3>
        <Scenario key={row.month} row={row} previous={history[index - 1]} />
      </div>
    </div>
  </section>;
}
