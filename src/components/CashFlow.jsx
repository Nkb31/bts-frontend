import { useState } from "react";

const money = (paise) => (paise / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const label = (month) => new Date(month + "-01").toLocaleString("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });

export default function CashFlow({ data }) {
  const [selected, select] = useState(null);
  const [trend, setTrend] = useState(false);
  if (!data?.months?.length) return <p role="status" className="my-6 text-mute">Cash flow unavailable</p>;
  const { months, forecast } = data;
  const current = months.find(m => m.month === selected) ?? months.at(-1);
  const net = months.map(m => m.incoming - m.outgoing);
  const low = Math.min(0, ...net);
  const high = Math.max(0, ...net);
  const y = value => high === low ? 50 : 92 - 84 * (value - low) / (high - low);
  const points = net.map((value, i) => [(i + 0.5) * 100 / months.length, y(value)].join(",")).join(" ");
  const previous = months[months.indexOf(current) - 1];
  const change = previous ? current.outgoing - previous.outgoing : 0;
  const peak = Math.max(1, ...months.flatMap(m => [m.incoming, m.outgoing]));
  return (
    <section className="cash-flow feature-card my-8 rounded-2xl p-5 sm:p-6 font-geist text-ink" aria-label="Monthly cash flow">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-heading-lg font-medium">Cash flow</h2>
        <div aria-live="polite" className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm tabular-nums">
          <span><i className="inline-block size-2 rounded-full bg-cyan-500" /> In {money(current.incoming)}</span>
          <span><i className="inline-block size-2 rounded-full bg-amber-500" /> Out {money(current.outgoing)}</span>
        </div>
      </div>
      <div className="mt-6 grid gap-6 flow-layout">
        <div className="min-w-0">
          <div className="flow-controls">
            <div role="group" aria-label="Chart view">
              <button aria-pressed={!trend} onClick={() => setTrend(false)}>In &amp; out</button>
              <button aria-pressed={trend} onClick={() => setTrend(true)}>Net flow</button>
            </div>
            <span aria-live="polite">Net · {label(current.month)} <strong>{money(current.incoming - current.outgoing)}</strong></span>
          </div>
          <div className="flow-chart" data-trend={trend}>
          {trend && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <line x1="0" x2="100" y1={y(0)} y2={y(0)} stroke="var(--color-mute)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
            <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>}

          {months.map((m, i) => (
            <button type="button" key={m.month} aria-label={label(m.month)} aria-pressed={current === m} onClick={() => select(m.month)}
              className="min-w-0 rounded-lg py-2 transition-colors hover:bg-link-soft aria-pressed:bg-link-soft">
              {trend ? <span className="relative block h-28">
                <i className="net-point" style={{ top: y(net[i]) + "%" }} />
              </span> : <span className="flex h-28 items-end justify-center gap-1 border-b border-hairline">
                <span className="w-1/4 max-w-5 rounded-t bg-cyan-500" style={{ height: m.incoming / peak * 100 + "%" }} />
                <span className="w-1/4 max-w-5 rounded-t bg-amber-500" style={{ height: m.outgoing / peak * 100 + "%" }} />
              </span>}
              <span className="block mt-2 text-xs">{label(m.month).split(" ")[0]}</span>
            </button>
          ))}
          </div>
          {trend && <p className="text-xs text-body mt-2">Incoming minus outgoing transfers. The dashed line marks zero.</p>}
        </div>
        <div aria-live="polite" className="flow-detail space-y-2 text-body-sm">
          <h3 className="font-medium">Outgoing transfers · {label(current.month)}</h3>
          {!current.outgoing && <p className="text-mute">No outgoing transfers this month.</p>}
          {Object.entries(current.categories).sort((a,b) => b[1] - a[1]).map(([name, total]) => (
            <div key={name} data-category={name}>
              <div className="flex justify-between gap-2 tabular-nums"><span>{name}</span><span>{money(total)} · {Math.round(total / (current.outgoing || 1) * 100)}%</span></div>
              <div className="category-track" aria-hidden="true"><div style={{ width: (total / (current.outgoing || 1)) * 100 + "%" }} /></div>
            </div>
          ))}
          {previous && <p className="text-body">{change === 0 ? "Same outgoing total as" :
            money(Math.abs(change)) + (change > 0 ? " more sent than" : " less sent than")} {label(previous.month)}.</p>}
          <p className="text-mute">Separate funding · {money(current.funding)}</p>
          {current.unusual.length > 0 && <p>Unusually large transfers · {current.unusual.length}</p>}
        </div>
      </div>
      <div className="mt-5 text-body-sm text-mute">
        <p>Completed INR transfers in India time. Excludes funding and transfers between your accounts.</p>
        {forecast !== null && <p>Estimated outflow this month · {money(forecast)} · {data.method === "Neural network" ? "Experimental five-month neural estimate" : "Four-month average"}</p>}
      </div>
    </section>
  );
}
