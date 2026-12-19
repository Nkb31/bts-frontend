import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { FiArrowLeft, FiCopy, FiCreditCard, FiMessageSquare, FiMonitor, FiSend, FiShield, FiSmartphone, FiUser } from "react-icons/fi";
import Brand from "../components/Brand";
import api from "../services/api";
import ThemeToggle from "../components/ThemeToggle";
import useRequestKey from "../services/useRequestKey";

const tools = [
  ["Security", FiShield], ["Accounts", FiCreditCard], ["Payments", FiSend], ["Disputes", FiMessageSquare],
];

const panel = "banking-panel feature-card min-w-0 rounded-2xl p-4 sm:p-6 space-y-4 [overflow-wrap:anywhere]";
const heading = "flex items-center gap-2 text-xl font-semibold tracking-tight";
const field = "text-input w-full mt-1 min-w-0";
const button = "btn-primary-sm px-4 disabled:opacity-50";
const secondary = "btn-ghost-sm disabled:opacity-50";
const line = "border-t border-hairline pt-3 flex flex-wrap items-center gap-3 justify-between";
const date = value => new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) + " IST";
const money = amount => amount.toLocaleString("en-IN", { currency: "INR", style: "currency" });
const ref = id => "…" + id.slice(-8);

function Password() {
  return <label className="block min-w-0">Current password<input className={field} autoComplete="current-password" name="password" type="password" required /></label>;
}

function Security({ data, run, busy, finish }) {
  const [setup, setSetup] = useState(null);
  const [copyMessage, setCopyMessage] = useState("");
  async function copyId() {
    try {
      await navigator.clipboard.writeText(data.userId);
      setCopyMessage("User ID copied.");
    } catch {
      setCopyMessage("Select the user ID above and copy it manually.");
    }
  }
  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    if (!data.enabled && !setup) {
      run("/security/setup", body, value => { setSetup(value); form.reset(); });
    } else {
      run("/security/factor", { ...body, enable: !data.enabled }, finish);
    }
  }
  return <div className="grid gap-5 lg:grid-cols-2 items-start">
    {data.userId && <section className="lg:col-span-2 rounded-2xl border border-hairline bg-link-soft flex flex-wrap items-center gap-4 p-4 sm:p-6">
      <FiUser aria-hidden className="hidden sm:block text-link" size={26} />
      <div className="min-w-0 flex-1 basis-60 space-y-1">
        <h2 className="font-medium text-sm">Your BTS user ID</h2>
        <code className="block select-all break-all text-[14px] sm:text-lg">{data.userId}</code>
        <p className="text-body-sm text-mute">Only share this ID with a trusted administrator to request reviewer access.</p>
      </div>
      <div>
        <button type="button" className={secondary + " inline-flex items-center bg-canvas-elevated gap-2"} onClick={copyId}><FiCopy aria-hidden /> Copy ID</button>
        <p role="status" className="text-body-sm text-link empty:hidden mt-1">{copyMessage}</p>
      </div>
    </section>}
    <section className={panel}>
      <h2 className={heading}><FiSmartphone aria-hidden className="text-link shrink-0" />Authenticator app</h2>
      <p className="text-mute">{data.enabled ? "Enabled. Enter your password and a fresh authenticator or recovery code to disable." :
        "Add a second sign-in step with an authenticator app."} Changing this setting signs out every device.</p>
      <form className="space-y-4" onSubmit={submit}>
        {setup && <div className="space-y-2">
          <p>Scan this code within 10 minutes, then confirm your password and the code from the app.</p>
          <img className="rounded-lg" src={setup.qr} alt="Authenticator setup QR code" />
          <details><summary className="cursor-pointer text-link">Manual setup key</summary><code className="break-all">{setup.secret}</code></details>
        </div>}
        <Password />
        {(setup || data.enabled) && <label className="block">Verification code<input className={field} name="otp" required autoComplete="one-time-code" /></label>}
        <button className={button} disabled={busy}>{data.enabled ? "Disable authenticator" : setup ? "Confirm and enable" : "Start setup"}</button>
        {setup && <button className={secondary} type="button" onClick={() => setSetup(null)}>Cancel</button>}
      </form>
    </section>
    <section className={panel}>
      <h2 className={heading}><FiMonitor aria-hidden className="text-link shrink-0" />Devices and sign-in history</h2>
      <p className="text-mute">Successful sign-ins from the past 30 days, up to 100.</p>
      {!data.sessions.length && <p>No recent sign-ins.</p>}
      {data.sessions.map(s => <div key={s._id} className={line}>
        <div className="min-w-0">
          <p className="font-medium">{s._id === data.current && <span className="text-link">This device · </span>}{s.method}</p>
          <p className="text-body-sm text-mute">{date(s.createdAt)}</p>
          {s.device && <details className="text-body-sm">
            <summary className="cursor-pointer text-link">Device details</summary>
            <p className="text-mute break-all">{s.device}</p>
          </details>}
        </div>
        {s.revoked ? "Signed out" : new Date(s.expires) <= new Date() ? "Expired" :
          <button className={secondary} disabled={busy} onClick={() => run("/security/" + s._id, null,
            s._id === data.current ? () => finish({ codes: [] }) : undefined, "DELETE")}>Sign out</button>}
      </div>)}
    </section>
  </div>;
}

function Payments({ data, accounts, run, busy }) {
  const [keyFor, resetKey] = useRequestKey();
  const [draft, setDraft] = useState(null);
  const active = accounts.filter(a => a.status === "Active" && a.currency === "INR");
  function preview(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const due = new Date(values.due + ":00+05:30").toISOString();
    const amountPaise = Math.round(Number(values.amount)*100);
    setDraft({ ...values, due, amountPaise, key: keyFor(values.from, values.payee, amountPaise, due, values.frequency) });
  }
  return <>
    <section className={panel}>
      <h2 className={heading}>Beneficiaries</h2>
      <form className="grid grid-cols-1 [&>label]:min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end" onSubmit={e => {
        e.preventDefault();
        const form = e.currentTarget;
        run("/banking/payee", Object.fromEntries(new FormData(form)), () => form.reset());
      }}>
        <label>Name<input name="name" required maxLength={60} className={field} /></label>
        <label>Account ID<input name="account" required pattern="[a-fA-F0-9]{24}" className={field} /></label>
        <button className={button} disabled={busy}>Save beneficiary</button>
      </form>
      {data.payees.map(p => <div className={line} key={p._id}>
        <span className="break-all">{p.name} · {p.account}</span>
        <button disabled={busy} className={secondary} onClick={() => run("/banking/remove", { id: p._id })}>Remove</button>
      </div>)}
    </section>
    <section className={panel}>
      <h2 className={heading}>Scheduled transfers</h2>
      {!active.length || !data.payees.length ? <p>Scheduling requires an active account and a saved beneficiary.</p> :
        draft ? <form className="space-y-3 break-words" onSubmit={e => {
          e.preventDefault();
          run("/banking/schedule", { ...draft, password: e.currentTarget.elements.password.value }, () => { resetKey(); setDraft(null); });
        }}>
          <p>Send {money(draft.amountPaise/100)} from {ref(draft.from)} to {data.payees.find(p => p._id === draft.payee)?.name} · {data.payees.find(p => p._id === draft.payee)?.account}</p>
          <p>Starts {date(draft.due)} · {draft.frequency}{draft.frequency !== "once" && " until cancelled or paused"}.</p>
          <Password />
          <button disabled={busy} className={button}>Confirm schedule</button>
          <button type="button" className={secondary} disabled={busy} onClick={() => setDraft(null)}>Back</button>
        </form> : <form className="grid grid-cols-1 [&>label]:min-w-0 gap-3 sm:grid-cols-2 items-end" onSubmit={preview}>
          <label>From<select className={field} name="from">{active.map(a => <option value={a._id} key={a._id}>{ref(a._id)}</option>)}</select></label>
          <label>To<select className={field} name="payee">{data.payees.map(p => <option value={p._id} key={p._id}>{p.name} · {ref(p.account)}</option>)}</select></label>
          <label>Amount in INR<input type="number" name="amount" min="0.01" step="0.01" className={field} required /></label>
          <label>Start time in India<input className={field} type="datetime-local" name="due" required /></label>
          <label>Repeat<select name="frequency" className={field}><option value="once">Once</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
          <button className={button} disabled={busy}>Review schedule</button>
        </form>}
      {data.schedules.map(s => <div key={s._id} className={line}>
        <div className="min-w-0 break-words"><p>{s.name} · {money(s.amountPaise/100)} · {s.frequency}</p>
          <p className="text-mute">{s.status} · {date(s.due)}</p>
          {s.status === "paused" && <p>{s.failure} Cancel and create a new schedule to restart.</p>}</div>
        {["active","paused"].includes(s.status) && <button disabled={busy} className={secondary} onClick={() => run("/banking/cancel", { id: s._id })}>Cancel schedule</button>}
      </div>)}
    </section>
  </>;
}

function Disputes({ transaction, data, operations, run, busy }) {
  return <>
    <section className={panel}>
      <h2 className={heading}>Dispute a transaction</h2>
      <p>Use the full reference from a PDF statement. Filing a dispute does not reverse the payment.</p>
      <form className="space-y-3" onSubmit={e => {
        e.preventDefault();
        const form = e.currentTarget;
        run("/banking/dispute", Object.fromEntries(new FormData(form)), () => form.reset());
      }}>
        <label className="block">Transaction reference<input className={field} name="transaction" defaultValue={transaction} required pattern="[a-fA-F0-9]{24}" /></label>
        <label className="block">Reason<textarea className={field} name="reason" required maxLength={500} /></label>
        <button className={button} disabled={busy}>Submit dispute</button>
      </form>
      {data.disputes.map(d => <div key={d._id} className="border-t border-hairline pt-3 break-words">
        <p>{money(d.amount)} · {ref(d.transaction)} · {d.status}</p><p>{d.reason}</p>{d.resolution && <p>Reviewer response · {d.resolution}</p>}
      </div>)}
    </section>
    {operations && <>
      <section className={panel}><h2 className={heading}>Open disputes</h2>
        {!operations.disputes.length && <p>No open disputes.</p>}
        {operations.disputes.map(d => <form key={d._id} className="space-y-3 border-t border-hairline pt-3" onSubmit={e => {
          e.preventDefault();
          run("/banking/resolve", { id: d._id, resolution: e.currentTarget.elements.resolution.value });
        }}>
          <p className="break-all">{d.transaction} · {money(d.amount)}</p><p className="break-words">{d.reason}</p>
          <label className="block">Response to customer<textarea className={field} name="resolution" required maxLength={500} /></label>
          <button className={button} disabled={busy}>Close dispute</button>
        </form>)}
      </section>
      <section className={panel}><h2 className={heading}>Recent audit events</h2>
        {operations.audit.map(e => <div key={e._id} className={line}>
          <span>{date(e.createdAt)} · {e.action}</span>
          <span>Actor {e.actor ? ref(e.actor) : "System"} · Record {ref(e.resource)}</span>
        </div>)}
      </section>
    </>}
  </>;
}

export default function Banking() {
  const token = localStorage.getItem("token");
  const transaction = useLocation().state?.transaction;
  const [tab, setTab] = useState(transaction ? "Disputes" : "Security");
  const [view, setView] = useState(null);
  const [revision, refresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [codes, setCodes] = useState(null);
  const [expired, expire] = useState(false);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const opts = { signal: controller.signal, headers: { Authorization: "Bearer " + token } };
    async function load() {
      const [identity, banking, accounts] = await Promise.all(["/api/security", "/api/banking", "/api/accounts"].map(url => api.get(url, opts)));
      const operations = banking.data.reviewer && tab === "Disputes" ? (await api.get("/api/banking/operations", opts)).data : null;
      if (!controller.signal.aborted) setView({ identity: identity.data, data: banking.data, accounts: accounts.data.accounts, operations });
    }
    load().catch(err => {
      if (controller.signal.aborted) return;
      if (err.response?.status === 401) expire(true);
      else setMessage("Couldn’t load account settings. Please refresh.");
    });
    return () => controller.abort();
  }, [token, revision, tab]);

  async function run(path, body, done, method = "POST") {
    setBusy(true);
    setMessage("");
    try {
      const response = await api({ url: "/api" + path, method, data: body, headers: { Authorization: "Bearer " + token } });
      done?.(response.data);
      setMessage("Changes saved.");
      refresh(n => n + 1);
    } catch (err) {
      if (err.response?.status === 401) expire(true);
      setMessage(err.response?.data?.message || (err.response?.status === 409 ? "Conflict. Check existing records and active schedules." : "Check the details and try again."));
    } finally { setBusy(false); }
  }

  function finish({ codes }) {
    localStorage.removeItem("token");
    setCodes(codes);
  }
  if (codes?.length) return <main id="main-content" className="mx-auto max-w-lg px-4 py-8 space-y-5 text-ink">
    <h1 className={heading}>Save your recovery codes</h1>
    <p>Keep these codes private. Each works once. This is the only time they are shown.</p>
    <pre className="whitespace-pre-wrap break-all rounded-xl bg-link-soft p-5">{codes.join("\n")}</pre>
    <Link className="text-link" to="/login">I saved my codes · Sign in again</Link>
  </main>;
  if (!token || expired) return <Navigate to="/login" replace />;
  return <main id="main-content" className="mx-auto w-full max-w-[68rem] px-4 sm:px-6 pb-10 space-y-5 font-geist text-ink">
    <div className="flex items-center gap-4 py-4 border-b border-hairline">
      <Link to="/dashboard" className="mr-auto"><Brand /></Link>
      <Link to="/dashboard" className="flex items-center gap-1.5 text-link font-medium text-sm"><FiArrowLeft aria-hidden />Dashboard</Link>
      <ThemeToggle />
    </div>
    <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight pt-2">Manage banking</h1>
    <nav aria-label="Account tools" className="grid grid-cols-4 sm:flex sm:gap-3 border-b border-hairline">
      {tools.map(([name, Icon]) => <button key={name}
        className="flex flex-col sm:flex-row justify-center items-center gap-1 sm:gap-2 py-3 sm:px-5 text-xs sm:text-base font-medium rounded-t-lg border-b-2 border-transparent text-mute cursor-pointer hover:bg-link-soft aria-pressed:bg-link-soft aria-pressed:border-link aria-pressed:text-link"
        aria-pressed={tab === name} disabled={busy} onClick={() => { setTab(name); setMessage(""); }}>
        <Icon aria-hidden size={18} />{name}
      </button>)}
    </nav>
    <p role="status" className="text-body-sm empty:hidden">{message || (!view ? "Loading…" : "")}</p>
    {view && tab === "Security" && <Security data={view.identity} run={run} busy={busy} finish={finish} />}
    {view && tab === "Accounts" && <section className={panel}>
      <h2 className={heading}>Account controls</h2>
      <p>Freezing stops incoming and outgoing transfers. Scheduled payments due while frozen will pause.</p>
      {!view.accounts.length && <p>No accounts yet.</p>}
      {view.accounts.map(a => <form className={line} key={a._id + a.status} onSubmit={e => {
        e.preventDefault();
        run("/banking/freeze", { account: a._id, freeze: a.status === "Active", password: e.currentTarget.elements.password.value });
      }}>
        <span>{ref(a._id)} · {a.status}</span>
        {(a.status === "Active" || (a.status === "Frozen" && a.selfFrozen)) && <>
          <Password /><button disabled={busy} className={button}>{a.status === "Active" ? "Freeze" : "Unfreeze"}</button>
        </>}
      </form>)}
    </section>}
    {view && tab === "Payments" && <Payments data={view.data} accounts={view.accounts} run={run} busy={busy} />}
    {view && tab === "Disputes" && <Disputes transaction={transaction} data={view.data} operations={view.operations} run={run} busy={busy} />}
  </main>;
}
