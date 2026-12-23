import { useEffect, useRef, useState } from "react";
import { FiAlertCircle, FiArrowDownLeft, FiArrowUpRight, FiBell, FiCheck, FiClock, FiRepeat, FiX } from "react-icons/fi";
import TransferDialog from "./TransferDialog";

const storageKey = "bts.readPayments";
const keyFor = item => item._id + ":" + item.status;
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function label(item, ids) {
  if (item.status === "PENDING") return ["Payment pending", FiClock];
  if (item.status === "FAILED") return ["Payment failed", FiAlertCircle];
  if (item.status === "REVERSED") return ["Payment reversed", FiRepeat];
  if (item.status !== "COMPLETED") return ["Payment update", FiBell];
  if (!ids.has(item.fromAccount)) {
    return [item.transactionType === "DEPOSIT" || item.transactionType === "INITIAL" ? "Funds added" : "Money received", FiArrowDownLeft];
  }
  return ids.has(item.toAccount) ? ["Between accounts", FiRepeat] : ["Money sent", FiArrowUpRight];
}

function initialRead(transactions) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (Array.isArray(saved)) return new Set(saved);
  } catch { /* Private browsing may disable storage. */ }
  return new Set(transactions.map(keyFor));
}

export default function Notifications({ transactions, accounts, hidden, stale }) {
  const panel = useRef(null);
  const [read, setRead] = useState(() => initialRead(transactions));
  const [onlyNew, setOnlyNew] = useState(false);
  const [selected, setSelected] = useState(null);
  const ids = new Set(accounts.map(a => a._id));
  const unread = transactions.filter(item => !read.has(keyFor(item)));
  const rows = [...(onlyNew ? unread : transactions)].sort((a, b) =>
    Date.parse(b.updatedAt || b.createdAt) - Date.parse(a.updatedAt || a.createdAt));
  const detail = transactions.find(item => item._id === selected);
  const count = unread.length;

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify([...read].slice(-100)));
    } catch { /* Keep read state in memory. */ }
  }, [read]);

  function mark(items) {
    setRead(previous => new Set([...previous, ...items.map(keyFor)]));
  }

  return <>
    <button className="payment-bell" aria-label={count ? "Notifications, " + count + " unread" : "Notifications"}
      aria-haspopup="dialog" onClick={() => panel.current.showModal()}>
      <FiBell />
      {count > 0 && <span key={count}>{count}</span>}
    </button>
    <span className="sr-only" role="status">{count > 0 ? count + " unread payment updates" : ""}</span>
    <dialog ref={panel} className="payment-inbox" aria-label="Notifications"
      onClose={() => setOnlyNew(false)}>
      <div className="inbox-head">
        <div><p className="section-eyebrow">Payment activity</p><h2>Notifications</h2></div>
        <button aria-label="Close notifications" onClick={() => panel.current.close()}><FiX /></button>
      </div>
      <div className="inbox-tools">
        <button aria-pressed={!onlyNew} onClick={() => setOnlyNew(false)}>All</button>
        <button aria-pressed={onlyNew} onClick={() => setOnlyNew(true)}>Unread ({count})</button>
        {count > 0 && <button onClick={() => mark(unread)}>Mark all read</button>}
      </div>
      {stale && <p role="alert">Updates unavailable. Showing the last known payment status.</p>}
      <div className="inbox-rows">
        {rows.map(item => {
          const [title, Icon] = label(item, ids);
          const fresh = !read.has(keyFor(item));
          return <button key={item._id} data-unread={fresh} data-status={item.status}
            aria-haspopup="dialog" onClick={() => { mark([item]); setSelected(item._id); }}>
            <Icon aria-hidden="true" />
            <span>{fresh && <span className="sr-only">Unread </span>}{title}
              <small>{date.format(new Date(item.updatedAt || item.createdAt))} · …{item._id.slice(-6)}</small>
            </span>
            {!hidden && <strong>{money.format(item.amount)}</strong>}
          </button>;
        })}
        {!rows.length && <div className="inbox-empty">
          {onlyNew ? <FiCheck /> : <FiBell />}
          <strong>{onlyNew ? "You’re caught up" : "No payments yet"}</strong>
          <p>{onlyNew ? "No unread payment updates." : "New payments and status changes will appear here."}</p>
        </div>}
      </div>
      <footer>Latest 50 payments · Read status lasts for this tab.</footer>
    </dialog>
    {detail && <TransferDialog history transfer={detail} onClose={() => setSelected(null)} />}
  </>;
}
