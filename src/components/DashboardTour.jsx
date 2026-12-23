import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowDownLeft, FiArrowRight, FiArrowUpRight, FiBell, FiCheck, FiCompass, FiCreditCard, FiPieChart } from "react-icons/fi";

export function FirstSteps({ accounts, transactions, demo, canSend }) {
  const [collapsed, setCollapsed] = useState(false);
  const ids = new Set(accounts.map(account => account._id));
  const completed = transactions.filter(item => item.status === "COMPLETED");
  // The dashboard only has the latest 50 records. Avoid guessing about earlier activity.
  if (transactions.length >= 50 || completed.some(item => ids.has(item.fromAccount))) return null;
  const funded = completed.some(item => ids.has(item.toAccount));
  const steps = [
    [ids.size > 0, ids.size ? "Account created" : "Create your first account", "#accounts"],
    [funded, funded ? "Funds received" : demo && canSend ? "Add demo funds" : "Receive money", demo && canSend ? "#funding" : ids.size ? "#accounts" : null],
    [false, "Send a payment", canSend ? "#transfer-heading" : null],
  ];
  const count = steps.filter(([done]) => done).length;
  return <section className="first-steps" aria-label="Getting started">
    <div className="setup-head">
      <h2>Getting started</h2>
      <span>{count} of {steps.length} complete</span>
      <button aria-expanded={!collapsed} aria-controls="setup-tasks" onClick={() => setCollapsed(!collapsed)}>
        {collapsed ? "Show steps" : "Hide steps"}
      </button>
    </div>
    <div id="setup-tasks" hidden={collapsed}>
      <div className="setup-progress" aria-hidden="true"><span style={{ width: count / steps.length * 100 + "%" }} /></div>
      <ol>{steps.map(([done, label, href], index) => (
        <li key={index} data-done={done}>
          {done ? <span><span className="sr-only">Completed. </span>{label}</span> : href ? <Link to={href}>{label}</Link> : label}
        </li>
      ))}</ol>
    </div>
  </section>;
}

export default function DashboardTour({ username, hasAccounts, canSend, demo }) {
  const dialog = useRef(null);
  const [index, setIndex] = useState(0);
  const steps = [
    {
      title: username ? "Welcome, " + username : "Welcome to BTS",
      body: "Your overview brings balances and recent activity together. Use the eye beside Total balance to hide account balances.",
      action: "View accounts", to: "#accounts", icon: FiCreditCard, caption: "Your accounts",
    },
    {
      title: "Receive money",
      body: demo && canSend ? "Choose an active account and enter an amount in Add demo funds. You can try a payment after the deposit appears." :
        "Each account has its own ID. Use Copy ID on your account card to share it with someone sending you money.",
      action: demo && canSend ? "Go to demo funding" : "Find account IDs", to: demo && canSend ? "#funding" : "#accounts",
      icon: FiArrowDownLeft, caption: "Money in",
    },
    {
      title: "Check before you send",
      body: "Select an active INR account, choose a recipient and enter an amount. Review transfer lets you check the details before you confirm.",
      action: canSend ? "Open transfer form" : "View accounts", to: canSend ? "#transfer-heading" : "#accounts",
      icon: FiArrowUpRight, caption: "Money out",
    },
    {
      title: "Follow each payment",
      body: "The bell shows payment updates. Select a notification to see its status and copy its reference. Search recent transfers by note, ID or amount.",
      action: "View recent transfers", to: "#transactions-heading", icon: FiBell, caption: "Notifications",
    },
    {
      title: "Set a savings goal",
      body: "Open Planning to set a target for an account. Its card shows your progress as the balance changes. The money stays available to you.",
      action: "Explore planning", to: "/plans", icon: FiPieChart, caption: "Savings goals",
    },
  ];
  const step = steps[index];
  const Icon = step.icon;
  const last = index === steps.length - 1;
  const close = () => dialog.current.close();
  return <>
    <button type="button" className="tour-trigger" aria-haspopup="dialog"
      onClick={() => { setIndex(0); dialog.current.showModal(); }}>
      <FiCompass /> Dashboard tour
    </button>
    <dialog className="dashboard-tour" ref={dialog} aria-label="Dashboard tour">
      <div className="tour-head">
        <span>Step {index + 1} of {steps.length}</span>
        <button onClick={close}>Skip tour</button>
      </div>
      <div className="tour-meter" aria-hidden="true">{steps.map((s, i) => <i key={s.caption} data-on={i <= index} />)}</div>
      <div aria-live="polite" aria-atomic="true">
        <div key={index} className="tour-copy">
          <div className="tour-art" aria-hidden="true">
            <div><Icon /><span>{step.caption}</span><FiCheck /></div>
          </div>
          <h2>{step.title}</h2>
          <p>{step.body}</p>
          <Link to={hasAccounts ? step.to : "#accounts"} onClick={close}>
            {hasAccounts ? step.action : "Go to account setup"} <FiArrowUpRight />
          </Link>
        </div>
      </div>
      <div className="tour-buttons">
        <button disabled={!index} onClick={() => setIndex(index - 1)}>Back</button>
        <button className="btn-primary-sm" onClick={() => last ? close() : setIndex(index + 1)}>
          {last ? "Finish tour" : "Next"} {last ? <FiCheck /> : <FiArrowRight />}
        </button>
      </div>
    </dialog>
  </>;
}
