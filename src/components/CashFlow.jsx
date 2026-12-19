import { useState } from "react";

const money = (paise) => (paise / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const label = (month) => new Date(month + "-01").toLocaleString("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });

export default function CashFlow({ data }) {
  const [index, select] = useState(5);
  if (!data) return <p role="status" className="my-6 text-mute">Cash flow unavailable</p>;
  const { months, forecast } = data;
  const current = months[index];
  const peak = Math.max(1, ...months.flatMap(m => [m.incoming, m.outgoing]));
  return (
    <section className="feature-card my-8 rounded-2xl p-5 sm:p-6 font-geist text-ink" aria-label="Monthly cash flow">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-heading-lg font-medium">Cash flow</h2>
        <div className="flex gap-4 text-body-sm tabular-nums">
          <span><i className="inline-block size-2 rounded-full bg-cyan-500" /> In {money(current.incoming)}</span>
          <span><i className="inline-block size-2 rounded-full bg-amber-500" /> Out {money(current.outgoing)}</span>
        </div>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-[3fr_2fr]">
        <div className="grid grid-cols-6 gap-1">
          {months.map((m, i) => (
            <button type="button" key={m.month} aria-pressed={index === i} onClick={() => select(i)}
              className="min-w-0 rounded-lg py-2 transition-colors hover:bg-link-soft aria-pressed:bg-link-soft">
              <span className="flex h-28 items-end justify-center gap-1 border-b border-hairline">
                <span className="w-1/4 max-w-5 rounded-t bg-cyan-500" style={{ height: m.incoming / peak * 100 + "%" }} />
                <span className="w-1/4 max-w-5 rounded-t bg-amber-500" style={{ height: m.outgoing / peak * 100 + "%" }} />
              </span>
              <span className="block mt-2 text-xs">{label(m.month)}</span>
            </button>
          ))}
        </div>
        <div aria-live="polite" className="space-y-2 text-body-sm">
          <h3 className="font-medium">Outgoing transfers · {label(current.month)}</h3>
          {!current.outgoing && <p className="text-mute">No outgoing transfers this month.</p>}
          {Object.entries(current.categories).sort((a,b) => b[1] - a[1]).map(([name, total]) => (
            <div className="flex justify-between gap-2 tabular-nums" key={name}><span>{name}</span>{money(total)}</div>
          ))}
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
