import { Link } from "react-router-dom";
import { useState } from "react";
import { FiArrowUpRight, FiCopy, FiCreditCard } from "react-icons/fi";

function GoalProgress({ goal, amount }) {
  const saved = Math.round(amount * 100);
  const percent = Math.max(0, Math.min(100, Math.floor(saved * 100 / goal.target)));
  const milestone = [25, 50, 75, 100].find(step => step > percent);
  const remaining = ((goal.target - saved) / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });
  return <Link className="account-goal" to={"/plans?goal=" + goal.account}>
    <span><strong>{goal.name || "Savings goal"}</strong><b>{percent}%</b></span>
    <span className="milestone-track" aria-hidden="true"><i style={{ width: percent + "%" }} /></span>
    <span>{milestone ? remaining + " to go · Next milestone " + milestone + "%" : "Goal reached"} <FiArrowUpRight /></span>
  </Link>;
}

function AccountCard({ account, goal, balance, hidden, onSend }) {
  const [feedback, setFeedback] = useState("");
  const currency = account.currency || "INR";
  const amount = Number(balance) || 0;
  let formatted;
  try {
    formatted = amount.toLocaleString("en-IN", { style: "currency", currency });
  } catch {
    formatted = currency + " " + amount.toLocaleString("en-IN");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(account._id);
      setFeedback("Account ID copied.");
    } catch {
      setFeedback("Select the ID above to copy it manually.");
    }
  }

  return (
    <article className="feature-card account-card rounded-2xl p-5">
      <header>
        <FiCreditCard aria-hidden="true" />
        <h3>{currency} · …{account._id.slice(-8)}</h3>
        <span className="tool-status" data-active={account.status === "Active"}>{account.status}</span>
      </header>
      <p className="text-body-sm text-mute">Balance</p>
      <strong key={hidden ? "hidden" : formatted} className="account-amount">{hidden ? "••••••" : formatted}</strong>
      {goal?.target > 0 && currency === "INR" && <GoalProgress goal={goal} amount={amount} />}
      <p className="text-body-sm text-mute">Account ID</p>
      <code className="select-all break-all">{account._id}</code>
      <div className="account-actions">
        <button type="button" onClick={copy}><FiCopy />Copy ID</button>
        {onSend && <button type="button" onClick={onSend}>Send money<FiArrowUpRight /></button>}
      </div>
      <p className="text-body-sm text-body mt-2 empty:hidden" role="status">{feedback}</p>
    </article>
  );
}

export default AccountCard;
