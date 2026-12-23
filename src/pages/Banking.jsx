import SessionHistory from "../components/SessionHistory";
import WorkspaceHeader from "../components/WorkspaceHeader";
import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { FiCopy, FiCreditCard, FiMessageSquare, FiSend, FiShield, FiUser } from "react-icons/fi";
import api from "../services/api";
import Payments from "../components/Payments";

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
  const [disabling, setDisabling] = useState(false);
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
  return <div className="security-center grid gap-5 lg:grid-cols-[0.85fr_1.15fr] items-start">
    <section className={panel}>
      <div className="protection-head">
        <FiShield aria-hidden="true" />
        <div><p className="section-eyebrow">Sign-in protection</p>
          <h2 className={heading}>Authenticator app</h2>
        </div>
      </div>
      <div className="protection-state">
        <span className="tool-status" data-active={data.enabled}>{data.enabled ? "Enabled" : "Not enabled"}</span>
        <span>{data.enabled ? "Password and verification code" : "Add a second sign-in step"}</span>
      </div>
      {data.enabled && !disabling ? <>
        <p className="text-body">Use a code from your authenticator app when you sign in. You can also use a saved recovery code once.</p>
        <button className={secondary} disabled={busy} onClick={() => setDisabling(true)}>Manage authenticator</button>
      </> : <form className="space-y-4" onSubmit={submit}>
        {data.enabled ? <p>Enter your password and a fresh authenticator or recovery code to disable this sign-in step.</p> :
          <div className="factor-steps">
            <span aria-current={!setup ? "step" : undefined}>1. Verify password</span>
            <span aria-current={setup ? "step" : undefined}>2. Connect app</span>
          </div>}
        {!data.enabled && !setup && <p className="text-body">Enter your password to get a QR code for your authenticator app.</p>}
        {setup && <div className="space-y-2">
          <p>Scan this code within 10 minutes, then confirm your password and the code from the app.</p>
          <img className="rounded-lg max-w-full mx-auto" src={setup.qr} alt="Authenticator setup QR code" />
          <details><summary className="cursor-pointer text-link">Manual setup key</summary><code className="break-all">{setup.secret}</code></details>
        </div>}
        <Password />
        {(setup || data.enabled) && <label className="block">Verification code<input className={field} name="otp" inputMode={data.enabled ? "text" : "numeric"} required autoComplete="one-time-code" /></label>}
        <p className="text-body-sm text-body">{data.enabled ? "Disabling" : "Enabling"} the authenticator signs you out on every device.</p>
        <div className="flex flex-wrap gap-2">
        <button className={button} disabled={busy}>{data.enabled ? "Disable authenticator" : setup ? "Confirm and enable" : "Start setup"}</button>
        {(setup || disabling) && <button className={secondary} type="button" disabled={busy} onClick={event => {
          event.currentTarget.form.reset();
          setSetup(null);
          setDisabling(false);
        }}>Cancel</button>}
        </div>
      </form>}
    </section>
    <SessionHistory data={data} busy={busy} run={run} finish={finish} />
    {data.userId && <section className="lg:col-span-2 rounded-2xl border border-hairline bg-canvas-elevated flex flex-wrap items-center gap-4 p-4 sm:p-6">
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
  </div>;
}

function Disputes({ transaction, data, operations, run, busy }) {
  return <>
    <section className={panel}>
      <h2 className={heading}>Dispute a transaction</h2>
      <p>Use the reference on your receipt or PDF statement. Filing a dispute does not reverse the payment.</p>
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
  const [params, setParams] = useSearchParams();
  const tab = tools.find(([name]) => name.toLowerCase() === params.get("view"))?.[0]
    || (transaction ? "Disputes" : "Security");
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
      setMessage(path === "/security/setup" ? "Scan the QR code to finish setup." :
        path.startsWith("/security/") && method === "DELETE" ? "Session signed out." : "Changes saved.");
      refresh(n => n + 1);
    } catch (err) {
      if (err.response?.status === 401) expire(true);
      const error = err.response?.data?.message || (err.response?.status === 409 ? "Conflict. Check existing records and active schedules." : "Check the details and try again.");
      setMessage(error);
      return error;
    } finally { setBusy(false); }
  }

  function finish({ codes }) {
    localStorage.removeItem("token");
    setCodes(codes);
  }
  if (codes?.length) return <main id="main-content" tabIndex={-1} className="workspace mx-auto max-w-lg px-4 py-8 space-y-5 text-ink">
    <h1 className={heading}>Save your recovery codes</h1>
    <p>Keep these codes private. Each works once. This is the only time they are shown.</p>
    <pre className="whitespace-pre-wrap break-all rounded-xl bg-link-soft p-5">{codes.join("\n")}</pre>
    <Link className="text-link" to="/login">I saved my codes · Sign in again</Link>
  </main>;
  if (!token || expired) return <Navigate to="/login" replace />;
  return <main className="workspace tools-page container-responsive min-h-screen space-y-6 pb-10 text-ink">
    <WorkspaceHeader reviewer={view?.data.reviewer} title="Manage banking" label="Account tools" tools={tools} selection={tab} busy={busy}
      onSelect={name => { setParams({ view: name.toLowerCase() }, { state: transaction ? { transaction } : null }); setMessage(""); }} />
    {message && <p role="status" className="tool-message">{message}</p>}
    {!view && !message && <div className="account-skeleton" role="status" aria-label="Loading banking tools" />}
    {view && tab === "Security" && <Security data={view.identity} run={run} busy={busy} finish={finish} />}
    {view && tab === "Accounts" && <section className={panel}>
      <h2 className={heading}>Account controls</h2>
      <p>Freezing stops incoming and outgoing transfers. Scheduled payments due while frozen will pause.</p>
      {!view.accounts.length && <Link to="/dashboard#accounts" className="text-link">Create your first account</Link>}
      {view.accounts.map(a => <form className={line} key={a._id + a.status} onSubmit={e => {
        e.preventDefault();
        run("/banking/freeze", { account: a._id, freeze: a.status === "Active", password: e.currentTarget.elements.password.value });
      }}>
        <span className="account-state"><FiCreditCard aria-hidden /> {ref(a._id)} <span className="tool-status" data-active={a.status === "Active"}>{a.status}</span></span>
        {(a.status === "Active" || (a.status === "Frozen" && a.selfFrozen)) && <>
          <Password /><button disabled={busy} className={button}>{a.status === "Active" ? "Freeze" : "Unfreeze"}</button>
        </>}
      </form>)}
    </section>}
    {view && tab === "Payments" && <Payments data={view.data} accounts={view.accounts} run={run} busy={busy} />}
    {view && tab === "Disputes" && <Disputes transaction={transaction} data={view.data} operations={view.operations} run={run} busy={busy} />}
  </main>;
}
