import { useEffect, useState } from "react";
import api from "../services/api";

const money = paise => (paise / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const day = date => new Date(date).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" });
const card = "feature-card min-w-0 rounded-2xl p-5 sm:p-6";
const title = "text-heading-lg font-medium";
const options = () => ({ headers: { Authorization: "Bearer " + localStorage.getItem("token") } });

export default function HistorySearch({ question = "" }) {
  const [query, setQuery] = useState(question);
  const [request, submit] = useState(question ? { query: question, page: 1 } : null);
  const [response, setResponse] = useState(null);
  const busy = request && request !== response?.request;
  const hits = request && !busy ? response.data : null;
  const error = request && !busy && !hits ? "Search unavailable. Please try again." : "";
  const search = page => submit({ query, page });
  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    api.post("/api/plans/search", request, { ...options(), signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResponse({ request, data: { ...data, page: request.page } });
      }).catch(() => {
        if (!controller.signal.aborted) setResponse({ request, data: null });
      });
    return () => controller.abort();
  }, [request]);
  return (
    <section className={question ? "mt-4" : card}>
      {!question && <h2 className={title}>Find transactions</h2>}
      <p className="text-body-sm text-mute">Search six months of completed activity by category, note, reference or amount.</p>
      {!question && <form className="mt-4 flex gap-2" onSubmit={e => { e.preventDefault(); search(1); }}>
        <input className="text-input min-w-0 flex-1" aria-label="Transaction search" maxLength={120} disabled={busy}
          placeholder="Food over ₹500 last month" value={query} onChange={e => { setQuery(e.target.value); submit(null); }} />
        <button className="btn-primary-sm" disabled={busy}>{busy ? "Searching…" : "Search"}</button>
      </form>}
      {question && busy && <p role="status">Searching…</p>}
      {error && <p role="alert">{error}</p>}
      {hits && <div className="mt-4">
        <p role="status" className="text-body-sm text-mute">{hits.total} {hits.total === 1 ? "result" : "results"}</p>
        {hits.results.map(row => <div key={row.id} className="mt-3 flex flex-wrap justify-between gap-2 border-t border-hairline pt-3">
          <div className="min-w-0 break-words"><p>{row.direction} · {row.category}{row.note && " · " + row.note}</p>
            <p className="text-body-sm text-mute">{day(row.date)} · Account …{row.party} · Ref …{row.id.slice(-8)}</p></div>
          <span className="font-medium tabular-nums">{money(row.amount)}</span>
        </div>)}
        {hits.total > 20 && <div className="mt-4 flex justify-between">
          <button className="btn-ghost-sm disabled:opacity-50" disabled={busy || hits.page === 1} onClick={() => search(hits.page-1)}>Previous</button>
          <button className="btn-ghost-sm disabled:opacity-50" disabled={busy || hits.page*20 >= hits.total} onClick={() => search(hits.page+1)}>Next</button>
        </div>}
      </div>}
    </section>
  );
}
