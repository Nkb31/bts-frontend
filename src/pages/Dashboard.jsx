import { listen } from "../services/live";
import { Assistant } from "../components/Insights";
import useRequestKey from "../services/useRequestKey";
import CashFlow from "../components/CashFlow";
import { Waves } from "../components/CardArt";
import { useEffect, useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import Balance from "../components/Balance";
import { FiArrowUpRight, FiLayers } from "react-icons/fi";
import { FaUniversity } from "react-icons/fa";
import AccountCard from "../components/AccountCard";
import Notifications from "../components/Notifications";
import DashboardTour, { FirstSteps } from "../components/DashboardTour";
import Navbar from "../components/Navbar";
import api from "../services/api";
import TransferPanel from "../components/TransferPanel";
import TransactionHistory from "../components/TransactionHistory";

function formatCurrency(amount, currency) {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: currency || "INR" }).format(amount);
  } catch {
    return `${currency || ""} ${amount.toLocaleString("en-IN")}`.trim();
  }
}

function Dashboard() {
  const [requestKey, resetKey] = useRequestKey();
  const [revision, refresh] = useState({ notify: false });
  const refreshAccounts = () => refresh({ notify: false });
  const [username, setUsername] = useState("");
  const [hidden, setHidden] = useState(() => localStorage.getItem("hideBalances") === "true");
  const [accounts, setAccounts] = useState([]);
  const [balances, setBalances] = useState({});
  const [goals, setGoals] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [reviewer, setReviewer] = useState(false);
  const [demo, setDemo] = useState(false);
  const [payees, setPayees] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [funding, setFunding] = useState(false);
  const [depositAccountId, setDepositAccountId] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [error, setError] = useState("");
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();
  const [source, setSource] = useState("");
  const { hash, key } = useLocation();
  useEffect(() => {
    if (loading || !hash) return;
    const section = document.getElementById(hash.slice(1));
    section?.focus({ preventScroll: true });
    section?.scrollIntoView();
  }, [loading, hash, key]);
  const token = localStorage.getItem("token");

  const active = accounts.filter(a => a.status === "Active" && a.currency === "INR");
  const totalsByCurrency = useMemo(() => accounts.reduce((totals, account) => {
    const currency = account.currency || "INR";
    totals[currency] = (totals[currency] || 0) + (Number(balances[account._id]) || 0);
    return totals;
  }, {}), [accounts, balances]);

  // Load goal metadata separately so planning forecasts never delay account access.
  useEffect(() => {
    if (!token || hidden) return;
    const controller = new AbortController();
    api.get("/api/plans", { signal: controller.signal, headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => {
        if (!controller.signal.aborted) setGoals(data.goals || []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setGoals([]);
      });
    return () => controller.abort();
  }, [token, hidden]);

  const current = analytics?.months.at(-1);
  const netFlow = current ? (current.incoming - current.outgoing) / 100 : null;

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return undefined;
    }
    let timer;
    const stop = listen(token, notify => {
      clearTimeout(timer);
      timer = setTimeout(() => refresh({ notify }), 300);
    });
    return () => { clearTimeout(timer); stop(); };
  }, [navigate, token]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const config = { signal, headers: { Authorization: `Bearer ${token}` } };
      try {
        const [accountRes, historyRes, analyticsRes] = await Promise.all([
          api.get("/api/accounts", config),
          api.get("/api/transactions", config),
          api.get("/api/transactions/analytics", config).catch(() => null),
        ]);
        if (signal.aborted) return;
        const list = accountRes.data.accounts;
        // Support rolling upgrades where the old API only has per-account balances.
        const amounts = accountRes.data.balances ?? Object.fromEntries(await Promise.all(
          list.map(async account => {
            const { data } = await api.get("/api/accounts/balance/" + account._id, config);
            return [account._id, data.balance];
          }),
        ));
        if (signal.aborted) return;
        setUsername(accountRes.data.username?.trim().split(/\s+/)[0] || "");
        setAccounts(list);
        setSource(previous => previous || list.find(a => a.status === "Active" && a.currency === "INR")?._id || "");
        setBalances(amounts);
        setDepositAccountId(previous => previous || list.find(a => a.status === "Active" && a.currency === "INR")?._id || "");
        setPayees(historyRes.data.payees || []);
        setTransactions(historyRes.data.transactions);
        setReviewer(historyRes.data.reviewer === true);
        setDemo(historyRes.data.demoEnabled === true);
        setAnalytics(analyticsRes?.data ?? null);
        setRefreshFailed(false);
        if (revision.notify) setNotice("New account activity. Balances and recent transfers updated.");
      } catch (err) {
        if (signal.aborted) return;
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login", { replace: true });
          return;
        }
        setRefreshFailed(true);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [revision, navigate, token]);

  const createAccount = async () => {
    setCreating(true);
    setError("");
    setNotice("");
    try {
      await api.post("/api/accounts", {}, { headers: { Authorization: `Bearer ${token}` } });
      setNotice("Account created successfully.");
      refreshAccounts();
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login", { replace: true });
      } else setError("Unable to create the account. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const addFunds = async (event) => {
    event.preventDefault();
    if (!depositAccountId || Number(depositAmount) <= 0) {
      setError("Choose an account and enter a valid amount to add funds.");
      return;
    }

    setFunding(true);
    setError("");
    setNotice("");

    try {
      await api.post(
        "/api/transactions/deposit",
        {
          accountId: depositAccountId,
          amount: Number(depositAmount),
          idempotencyKey: requestKey(depositAccountId, Number(depositAmount)),
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setNotice("Funds added successfully.");
      setDepositAmount("");
      resetKey();
      refreshAccounts();
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login", { replace: true });
      } else {
        setError(err.response?.data?.message || "Unable to add funds. Please try again.");
      }
    } finally {
      setFunding(false);
    }
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const topCategory = Object.entries(current?.categories ?? {}).sort((a,b) => b[1] - a[1])[0];

  if (!token) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen dashboard-shell">
      <Navbar hasAccounts={accounts.length > 0} reviewer={reviewer} canSend={active.length > 0}>
        {!loading && (!refreshFailed || accounts.length > 0) && <Notifications
          transactions={transactions} accounts={accounts} hidden={hidden} stale={refreshFailed} />}
      </Navbar>
      <main id="main-content" tabIndex={-1} className="container-responsive py-6 sm:py-8 lg:py-12">
        <header id="overview" className="mb-8 flex scroll-mt-24 flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="section-eyebrow mb-2">Personal banking</p>
            <h1 key={username} className="font-geist font-medium text-3xl sm:text-4xl lg:text-5xl tracking-tight text-ink">{username ? greeting + ", " + username : "Account overview"}</h1>
            <p className="mt-2 font-geist text-body-md text-body">{accounts.length > 0 && topCategory && !hidden && !refreshFailed
              ? topCategory[0] + " is your largest outgoing category this month at " + formatCurrency(topCategory[1] / 100, "INR") + "."
              : "View your accounts, transfers and monthly cash flow."}</p>
          </div>
          <div className="overview-actions">
            {!loading && !refreshFailed && <DashboardTour username={username} hasAccounts={accounts.length > 0} canSend={active.length > 0} demo={demo} />}
            {(accounts.length > 0 || loading) && <button onClick={createAccount} aria-busy={creating} disabled={creating || loading || refreshFailed} className="btn-primary w-full sm:w-auto disabled:cursor-not-allowed disabled:opacity-50">
            {creating ? "Creating account..." : "Create account"}
          </button>}
          </div>
        </header>

        {refreshFailed && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-error p-4">
          Balances may be out of date. We couldn’t refresh your accounts.
          <button type="button" className="btn-ghost-sm" onClick={refreshAccounts}>Retry</button>
        </div>}
        {!loading && !refreshFailed && <FirstSteps accounts={accounts} transactions={transactions} demo={demo} canSend={active.length > 0} />}
        {(loading || accounts.length > 0) && <section className="hero-card relative overflow-hidden rounded-2xl p-6 sm:p-8 lg:p-10">
          <Waves />
          <div className="relative grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <Balance hidden={hidden} onToggle={() => {
                localStorage.setItem("hideBalances", String(!hidden));
                setHidden(!hidden);
              }} loading={loading} amounts={Object.entries(totalsByCurrency).map(([currency,total]) => formatCurrency(total, currency))} />
              <div className="balance-actions">
                {active.length > 0 && <a href="#transfer-heading"><FiArrowUpRight /> Send money</a>}
                <a href="#accounts"><FiLayers /> Accounts</a>
              </div>
            </div>

            <div className="space-y-3">
              <div className="mini-panel">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-geist text-body-sm text-white/80">Accounts</span>
                  <span className="font-geist text-2xl font-medium text-white">{loading ? "—" : accounts.length}</span>
                </div>
              </div>
              <div className="mini-panel">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-geist text-body-sm text-white/80">Net flow</span>
                  <span className={`font-geist text-xl font-medium ${hidden ? "text-white" : netFlow >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                    {hidden ? "••••••" : current ? formatCurrency(netFlow, "INR") : "—"}
                  </span>
                </div>
                <p className="mt-2 font-geist text-body-sm text-white/70">{loading ? "Loading recent activity" : "This month · excluding funding"}</p>
              </div>
            </div>
          </div>
        </section>}

        {!loading && accounts.length > 0 && <><CashFlow data={analytics} /><Assistant token={token} analytics={analytics} /></>}

        {error && <div role="alert" className="mt-6 bg-error-deep/10 border border-error text-error rounded-sm px-4 py-3 font-geist text-body-sm">{error}</div>}
        {notice && <div role="status" className="mt-6 bg-cyan-soft border border-cyan text-ink rounded-sm px-4 py-3 font-geist text-body-sm">{notice}</div>}

        {demo && active.length > 0 && (
          <div id="funding" tabIndex={-1} className="mb-8 feature-card rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="section-eyebrow mb-2">Add funds</p>
                <h2 className="font-geist font-medium text-heading-lg text-ink">Top up an account</h2>
              </div>
              <span className="font-geist text-body-sm text-mute">Demo funding</span>
            </div>
            <form onSubmit={addFunds} className="mt-5 grid gap-4 md:grid-cols-[1.2fr_0.8fr_auto] md:items-end">
              <label className="font-geist text-label-sm text-ink">
                Account
                <select value={active.some(a => a._id === depositAccountId) ? depositAccountId : ""} onChange={(event) => setDepositAccountId(event.target.value)} className="text-input w-full mt-2" required>
                  <option disabled value="">Choose an active account</option>
                  {active.map((account) => (
                    <option key={account._id} value={account._id}>{account._id.slice(-8)} · {account.currency}</option>
                  ))}
                </select>
              </label>
              <label className="font-geist text-label-sm text-ink">
                Amount
                <input type="number" min="0.01" step="0.01" inputMode="decimal" value={depositAmount} onChange={(event) => setDepositAmount(event.target.value)} className="text-input w-full mt-2" placeholder="0.00" required />
              </label>
              <button type="submit" disabled={funding} className="btn-primary w-full md:w-auto disabled:opacity-50 disabled:cursor-not-allowed">
                {funding ? "Adding..." : "Add funds"}
              </button>
            </form>
          </div>
        )}

        <div id="accounts" tabIndex={-1} className="scroll-mt-24">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <p className="section-eyebrow mb-2">Portfolio</p>
              <h2 className="font-geist font-medium text-heading-lg text-ink">Your accounts</h2>
            </div>
            <span className="text-body-sm text-mute">{accounts.length} {accounts.length === 1 ? "account" : "accounts"}</span>
          </div>
          {loading ? (
            <div role="status" aria-label="Loading accounts" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1,2,3].map(i => <div key={i} className="account-skeleton" />)}
            </div>
          ) : refreshFailed && !accounts.length ? (
            <p className="feature-card">Account list unavailable.</p>
          ) : accounts.length === 0 ? (
            <div className="feature-card text-center py-12">
              <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-hairline-soft text-mute" aria-hidden="true">
                <FaUniversity className="text-2xl" />
              </div>
              <p className="mb-4 font-geist text-body-md text-mute">Your first account starts here</p>
              <p className="mb-6 font-geist text-body-sm text-mute">Create an account to get an ID you can share to receive transfers.</p>
              <button onClick={createAccount} aria-busy={creating} disabled={creating} className="btn-primary disabled:opacity-50">{creating ? "Creating..." : "Create first account"}</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
              {accounts.map((account) => (
                <AccountCard goal={hidden || refreshFailed ? null : goals.find(g => g.account === account._id)} onSend={active.includes(account) ? () => {
                  setSource(account._id);
                  navigate("#transfer-heading");
                } : undefined} hidden={hidden} key={account._id} account={account} balance={balances[account._id] ?? 0} />
              ))}
            </div>
          )}
        </div>

        {!loading && accounts.length > 0 && (
          <div id="activity" tabIndex={-1} className="mt-10 grid items-start gap-8 scroll-mt-24 xl:grid-cols-[1.2fr_0.8fr]">
            {active.length ? <TransferPanel balances={hidden || refreshFailed || loading ? null : balances} source={source} setSource={setSource} payees={payees} accounts={active} token={token} onComplete={refreshAccounts} /> :
              <p className="feature-card self-start">You need an active INR account to send a transfer.</p>}
            <TransactionHistory hidden={hidden} transactions={transactions} unusual={analytics?.months.flatMap(m => m.unusual)} accounts={accounts} />
          </div>
        )}
      </main>
    </div>
  );
}

export default Dashboard;
