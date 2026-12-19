import { useEffect, useState } from "react";
import api from "../services/api";

const short = id => id.slice(0, 6);
const money = paise => (paise / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
const stamp = ms => new Date(ms).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium" });

function Diagram({ focus, transfers, choose, highlighted }) {
  const neighbors = new Map();
  for (const e of transfers) {
    if (e.from !== focus && e.to !== focus) continue;
    const peer = e.from === focus ? e.to : e.from;
    neighbors.set(peer, (neighbors.get(peer) || 0) + 1);
  }
  const ids = [focus, ...[...neighbors.keys()].sort((a,b) => neighbors.get(b) - neighbors.get(a)).slice(0, 7)];
  const points = new Map(ids.map((id,i) => {
    const angle = (i - 1) * 2 * Math.PI / Math.max(1, ids.length - 1) - Math.PI / 2;
    return [id, i ? [180 + Math.cos(angle) * 130, 166 + Math.sin(angle) * 130] : [180,166]];
  }));
  const paths = new Map();
  for (const e of transfers) {
    if (!points.has(e.from) || !points.has(e.to)) continue;
    const key = e.from + "-" + e.to;
    const path = paths.get(key) || { from: e.from, to: e.to, count: 0 };
    path.count++;
    paths.set(key, path);
  }
  return <figure className="min-w-0">
    <svg viewBox="0 0 360 332" className="mx-auto w-full max-w-md" aria-label="Transfer directions between account aliases">
      <defs><marker id="net-tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto" markerUnits="userSpaceOnUse">
        <path d="M0 0 L10 5 L0 10 Z" fill="var(--color-link)" />
      </marker></defs>
      {[...paths].map(([key,{ from, to, count }]) => {
        const [x,y] = points.get(from), [a,b] = points.get(to);
        const distance = Math.hypot(a-x, b-y);
        const dx = (a-x)/distance, dy = (b-y)/distance;
        const offset = paths.has(to + "-" + from) ? 5 : 0;
        return <line key={key} x1={x+dx*29-dy*offset} y1={y+dy*29+dx*offset}
          x2={a-dx*31-dy*offset} y2={b-dy*31+dx*offset} markerEnd="url(#net-tip)"
          stroke="var(--color-link)" strokeWidth={Math.min(4, 1 + Math.log2(count))}>
          <title>{short(from)} → {short(to)} · {count} transfers</title>
        </line>;
      })}
      {[...points].map(([id,[x,y]]) => <g key={id} transform={`translate(${x} ${y})`} tabIndex={0}
        role="button" aria-label={"Inspect " + id} onClick={() => choose(id)} className="cursor-pointer"
        onKeyDown={e => { if (["Enter", " "].includes(e.key)) { e.preventDefault(); choose(id); } }}>
        <circle r="28" fill={id === focus ? "var(--color-link)" : "var(--color-canvas)"} stroke="var(--color-link)" strokeWidth="2" />
        <text y="4" fontSize="11" fontWeight="600" textAnchor="middle"
          fill={id === focus ? "var(--color-canvas)" : "var(--color-ink)"}>{short(id)}</text>
      </g>)}
    </svg>
    <figcaption className="text-body-sm text-mute">{highlighted ? "Selected loop in transfer order." :
      "Up to seven most frequent peers. Thicker arrows mean more transfers."} Select a node to inspect it.</figcaption>
  </figure>;
}

function Explorer({ data }) {
  const { accounts, edges, cycles } = data;
  const [focus, setFocus] = useState(accounts[0].id);
  const [loop, setLoop] = useState("");
  const [page, setPage] = useState(0);
  const [group, setGroup] = useState("");
  const [filter, setFilter] = useState("");
  const node = accounts.find(n => n.id === focus);
  const groups = [...new Set(accounts.map(a => a.group))].sort((a,b) => a-b);
  const refs = new Set(filter ? edges.filter(e => e.ref.includes(filter)).flatMap(e => [e.from, e.to]) : []);
  const matching = accounts.filter(a => (!group || String(a.group) === group) && (!filter ||
    a.id.includes(filter) || refs.has(a.id)));
  const selected = loop === "" ? null : cycles[Number(loop)].map(id => edges[id]);
  const transfers = selected || edges.filter(e => e.from === focus || e.to === focus);
  function choose(id, index = "") {
    setFocus(id);
    setLoop(index);
    setPage(0);
  }
  return <>
    <p className="mt-2 text-body-sm">{accounts.length} accounts · {groups.length} communities · {edges.length} transfers · {cycles.length} return paths</p>
    {data.truncated && <p role="status">Only the latest 1,000 completed transfers were sampled before exclusions.</p>}
    {data.partial && <p role="status">Search limit reached. Some paths may be missing.</p>}
    <div className="mt-4 grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-2">
        <label className="block">Community
          <select className="text-input mt-1 w-full" value={group} onChange={e => setGroup(e.target.value)}>
            <option value="">All communities</option>
            {groups.map(g => <option key={g} value={g}>Group {g}</option>)}
          </select>
        </label>
        <input aria-label="Filter accounts" placeholder="Alias or last 8 of reference" className="text-input w-full"
          value={filter} onChange={e => setFilter(e.target.value.toLowerCase().trim())} maxLength={12} />
        <div className="max-h-56 overflow-y-auto" aria-label="Accounts">
          {!matching.length && <p>No matching accounts.</p>}
          {matching.map(a => <button key={a.id} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-link-soft aria-pressed:bg-link-soft"
            aria-pressed={a.id === focus} onClick={() => choose(a.id)}>
            <span className="font-medium">{a.id}</span>
            <span className="block text-mute">{a.loops} loops · {a.alerts} alerts · {a.peers} peers</span>
          </button>)}
        </div>
      </div>
      <div className="min-w-0">
        <label className="block">Trace a return path
          <select className="text-input mt-1 w-full" value={loop} onChange={e => {
            const index = e.target.value;
            choose(index === "" ? focus : edges[cycles[Number(index)][0]].from, index);
          }}>
            <option value="">Account neighborhood</option>
            {cycles.map((ids,i) => <option key={i} value={i}>{i+1} · {ids.map(id => short(edges[id].from)).join(" → ")} → {short(edges[ids[0]].from)}</option>)}
          </select>
        </label>
        <Diagram focus={focus} transfers={selected || edges} choose={choose} highlighted={!!selected} />
      </div>
      <div className="min-w-0 space-y-3">
        <h3 className="font-medium">Account {focus} · Group {node.group}</h3>
        <p>Sent {money(node.sent)} · Received {money(node.received)}</p>
        <p>{node.alerts} open or suspicious transfers · {node.linked} peers with alerts · {node.mutual} two-way peers</p>
        <p className="text-mute">{data.model === "limited" ? "Anomaly scoring needs at least 20 accounts." :
          data.model === "offline" ? "Model offline. Transfer paths are still available." :
          "Isolation score " + node.score.toFixed(3) + " · Higher scores indicate less common connections in this snapshot."}</p>
        <h3 className="font-medium">{selected ? "Return path" : "Recent transfers"} · IST</h3>
        {transfers.slice(page * 4, page * 4 + 4).map(e => <div key={e.id} className="border-t border-hairline pt-2">
          <p><button className="text-link underline" onClick={() => choose(e.from)}>{short(e.from)}</button> →{" "}
            <button className="text-link underline" onClick={() => choose(e.to)}>{short(e.to)}</button> · {money(e.amount)}</p>
          <p className="text-mute">{stamp(e.time)} · {e.status} · …{e.ref}</p>
        </div>)}
        {transfers.length > 4 && <div className="flex flex-wrap items-center justify-between">
          <button className="btn-ghost-sm" disabled={!page} onClick={() => setPage(page-1)}>Previous</button>
          {page+1} / {Math.ceil(transfers.length/4)}
          <button className="btn-ghost-sm" disabled={(page+1)*4 >= transfers.length} onClick={() => setPage(page+1)}>Next</button>
        </div>}
      </div>
    </div>
  </>;
}

function Snapshot({ token, days }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/reviews/network", {
      headers: { Authorization: "Bearer " + token }, params: { days }, signal: controller.signal, timeout: 12000,
    }).then(result => {
      if (!controller.signal.aborted) setData(result.data);
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.response?.status === 429 ?
        "Too many requests. Wait a minute before refreshing." : "Network unavailable. Refresh to retry.");
    });
    return () => controller.abort();
  }, [token, days]);
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p role="status">Building transfer network…</p>;
  if (!data.accounts.length) return <p>{data.truncated ? "No eligible transfers among the latest 1,000." : "No external transfers in this window."}</p>;
  return <Explorer data={data} />;
}

export default function Network({ token }) {
  const [days, setDays] = useState("7");
  return <section className="feature-card my-5 rounded-2xl p-4 text-body-sm sm:p-6" aria-label="Transfer network">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-heading-lg font-medium">Transfer network</h2>
      <select className="text-input" aria-label="Network window" value={days} onChange={e => setDays(e.target.value)}>
        <option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option>
      </select>
    </div>
    <p className="my-2 text-mute">Account aliases · External INR transfers only. Loops show similar amounts returning in two or three transfers within 24 hours. Connections alone do not establish fraud.</p>
    <Snapshot key={days} days={days} token={token} />
  </section>;
}
