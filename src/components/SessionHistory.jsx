import { useEffect, useRef, useState } from "react";
import { FiMonitor, FiSmartphone, FiChevronDown } from "react-icons/fi";

const timestamp = value => new Date(value).toLocaleString("en-IN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
}) + " IST";

function deviceName(agent = "") {
  const browser = [
    [/Edg(e|A|iOS)?\//, "Edge"], [/OPR\//, "Opera"], [/SamsungBrowser/, "Samsung Internet"],
    [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"],
  ].find(([pattern]) => pattern.test(agent))?.[1];
  const platform = ["iPhone", "iPad", "Android", "Windows", "Macintosh", "Linux"].find(os => agent.includes(os));
  return [browser, platform === "Macintosh" ? "macOS" : platform].filter(Boolean).join(" on ") || "Unrecognized browser";
}

function SessionRow({ session, current, busy, revoke }) {
  const dialog = useRef(null);
  const Icon = /Android|iPhone|iPad|Mobile/.test(session.device) ? FiSmartphone : FiMonitor;
  const name = deviceName(session.device);
  return <article className="session-row">
    <details>
      <summary>
        <Icon aria-hidden="true" />
        <span>
          <strong>{name}</strong>
          <small>{timestamp(session.createdAt)}</small>
        </span>
        <span className="tool-status" data-active={session.active}>
          {current ? "This session" : session.active ? "Active" : session.revoked ? "Signed out" : "Expired"}
        </span>
        <FiChevronDown aria-hidden="true" />
      </summary>
      <div className="session-info">
        <p>Signed in with {(session.method || "Unknown method")}</p>
        <p>{session.revoked ? "Signed out" : session.active ? "Expires" : "Expired"} · {timestamp(session.revoked || session.expires)}</p>
        {session.device && <p className="session-agent">{session.device}</p>}
        {session.active && <button className="btn-ghost-sm" disabled={busy} onClick={() => dialog.current.showModal()}>
          {current ? "Sign out here" : "Sign out this session"}
        </button>}
      </div>
    </details>
    <dialog ref={dialog} className="session-confirm" aria-labelledby={"confirm-" + session._id}>
      <h2 id={"confirm-" + session._id}>{current ? "Sign out here?" : "End this session?"}</h2>
      <p>{name} · {timestamp(session.createdAt)}</p>
      <p>{current ? "You’ll return to the sign-in page." : "This session will need to sign in again. You’ll stay signed in here."}</p>
      <div>
        <button className="btn-ghost-sm" onClick={() => dialog.current.close()}>Cancel</button>
        <button className="btn-primary-sm" disabled={busy || !session.active}
          onClick={() => { dialog.current.close(); revoke(); }}>Sign out</button>
      </div>
    </dialog>
  </article>;
}

export default function SessionHistory({ data, run, finish, busy }) {
  const [filter, setFilter] = useState("All");
  const [limit, setLimit] = useState(4);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const sessions = data.sessions.map(s => ({ ...s, active: !s.revoked && Date.parse(s.expires) > now }));
  const active = sessions.filter(s => s.active);
  const filtered = sessions
    .filter(s => filter === "All" || s.active === (filter === "Active"))
    .sort((a, b) => Number(b._id === data.current) - Number(a._id === data.current));
  return <section className="session-history feature-card min-w-0 rounded-2xl p-4 sm:p-6">
    <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight"><FiMonitor className="text-link" />Sign-in activity</h2>
    <p className="mt-2 text-body-sm text-body">Up to 100 successful sign-ins from the last 30 days. Device names are based on browser reports.</p>
    <div className="session-filters" role="group" aria-label="Filter sign-ins">
      {["All", "Active", "Ended"].map(name => <button key={name} aria-pressed={name === filter}
        onClick={() => { setFilter(name); setLimit(4); }}>
        {name} <span>{name === "All" ? sessions.length : name === "Active" ? active.length : sessions.length - active.length}</span>
      </button>)}
    </div>
    <div key={filter} className="session-results">
      {filtered.slice(0, limit).map(session => <SessionRow key={session._id} session={session} busy={busy}
        current={session._id === data.current} revoke={() => run("/security/" + session._id, null,
          session._id === data.current ? () => finish({ codes: [] }) : undefined, "DELETE")} />)}
      {!filtered.length && <p role="status" className="text-body-sm text-body py-5">
        {filter === "All" ? "No recent sign-ins." : filter === "Active" ? "No active sessions in this history." : "No signed-out or expired sessions."}
      </p>}
    </div>
    {filtered.length > limit && <button className="min-h-11 text-sm text-link" onClick={() => setLimit(limit + 8)}>
      Show more sign-ins ({filtered.length - limit} remaining)
    </button>}
  </section>;
}
