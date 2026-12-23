import { FiEye, FiEyeOff } from "react-icons/fi";

export default function Balance({ amounts, hidden, onToggle, loading }) {
  return (
    <div className="balance-display">
      <div className="flex items-center gap-2 text-body-sm text-white/90">
        Total balance
        <button type="button" onClick={onToggle} aria-label={hidden ? "Show balances" : "Hide balances"}>
          {hidden ? <FiEyeOff /> : <FiEye />}
        </button>
      </div>
      {loading ? <div className="balance-skeleton" aria-label="Loading balance" /> :
        <div key={String(hidden)} className="balance-values">
          {hidden ? <p aria-label="Balances hidden">••••••</p> :
            amounts.length ? amounts.map(amount => <p key={amount}>{amount}</p>) : <p>—</p>}
        </div>}
    </div>
  );
}
