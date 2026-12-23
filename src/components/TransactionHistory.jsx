import { useState } from "react";
import { FiArrowDownLeft, FiArrowUpRight, FiSearch, FiSliders, FiRepeat, FiChevronRight } from "react-icons/fi";
import TransferDialog from "./TransferDialog";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const icons = { Received: FiArrowDownLeft, Sent: FiArrowUpRight, Internal: FiRepeat };

export default function TransactionHistory({ transactions, accounts, unusual = [], hidden, demo = false }) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("Newest");
  const [detail, setDetail] = useState(null);
  const [limit, setLimit] = useState(5);
  const ids = new Set(accounts.map(account => account._id));
  function direction(item) {
    if (!ids.has(item.fromAccount)) return "Received";
    return ids.has(item.toAccount) ? "Internal" : "Sent";
  }
  const categories = [...new Set(transactions.map(t => t.category || "Other"))].sort();
  const statuses = [...new Set(transactions.map(t => t.status))].sort();
  const term = query.trim().toLowerCase().replace(/[₹,]/g, "");
  const visible = transactions.filter(item =>
    (filter === "All" || direction(item) === filter) &&
    (!category || (item.category || "Other") === category) &&
    (!status || item.status === status) &&
    (!term || [item.description, item.category, item._id, item.fromAccount, item.toAccount, item.amount, Number(item.amount).toFixed(2)]
      .some(value => String(value ?? "").toLowerCase().replace(/[₹,]/g, "").includes(term)))
  );
  if (sort === "Largest") visible.sort((a, b) => b.amount - a.amount);
  if (sort === "Smallest") visible.sort((a, b) => a.amount - b.amount);
  if (sort === "Oldest") visible.reverse();

  const spending = new Map();
  let sent = 0;
  for (const item of visible) {
    if (item.status !== "COMPLETED" || direction(item) !== "Sent") continue;
    const key = item.category || "Other";
    const paise = Math.round(item.amount * 100);
    sent += paise;
    spending.set(key, (spending.get(key) || 0) + paise);
  }
  const breakdown = [...spending].sort((a, b) => b[1] - a[1]);
  const advanced = Boolean(category || status || sort !== "Newest");
  function reset() {
    setFilter("All");
    setQuery("");
    setCategory("");
    setStatus("");
    setSort("Newest");
    setLimit(5);
  }

  return (
    <section className="activity-list feature-card-elevated" aria-labelledby="transactions-heading">
      <p className="section-eyebrow">{demo ? "Sample activity" : "Activity"}</p>
      <h2 id="transactions-heading" tabIndex={-1} className="text-heading-lg font-medium mt-2">Recent transfers</h2>
      {transactions.length > 0 && <>
        <p className="text-body-sm text-body mt-1">Search your latest {transactions.length === 50 ? "50 transfers" : "activity"}. Select a transfer for details.</p>
        <div className="activity-tools">
          <label>
            <FiSearch aria-hidden="true" />
            <input type="search" aria-label="Search recent transfers" placeholder="Note, ID, amount"
              value={query} onChange={e => { setQuery(e.target.value); setLimit(5); }} />
          </label>
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            <FiSliders aria-hidden="true" /> Filters{advanced ? " •" : ""}
          </button>
        </div>
        {expanded && <div className="activity-options">
          <label>Category<select className="text-input" value={category} onChange={e => { setCategory(e.target.value); setLimit(5); }}>
            <option value="">All</option>
            {categories.map(name => <option key={name}>{name}</option>)}
          </select></label>
          <label>Status<select className="text-input" value={status} onChange={e => { setStatus(e.target.value); setLimit(5); }}>
            <option value="">All</option>
            {statuses.map(name => <option key={name}>{name}</option>)}
          </select></label>
          <label>Sort by<select className="text-input" value={sort} onChange={e => { setSort(e.target.value); setLimit(5); }}>
            {["Newest", "Oldest", "Largest", "Smallest"].map(name => <option key={name}>{name}</option>)}
          </select></label>
        </div>}
        <div className="activity-filter" role="group" aria-label="Transfer direction">
          {["All", "Sent", "Received", "Internal"].map(name => (
            <button key={name} aria-pressed={filter === name} onClick={() => { setFilter(name); setLimit(5); }}>{name}</button>
          ))}
        </div>
        {!hidden && sent > 0 && <div className="activity-spend">
          <div className="flex flex-wrap justify-between gap-1"><span>Completed payments sent</span><strong>{money.format(sent / 100)}</strong></div>
          <div className="spending-strip" aria-hidden="true">
            {breakdown.map(([name, value]) => <span key={name} data-category={name} style={{ flex: value }} />)}
          </div>
          <div className="spending-legend">
            {breakdown.map(([name, value]) => <button key={name} data-category={name}
              aria-pressed={category === name} onClick={() => { setCategory(category === name ? "" : name); setLimit(5); }}>
              {name} {Math.round(value / sent * 100)}%
            </button>)}
          </div>
        </div>}
        <div className="activity-count">
          <span role="status">{visible.length} {visible.length === 1 ? "transfer" : "transfers"}</span>
          {(query || advanced || filter !== "All") && <button onClick={reset}>Reset all</button>}
        </div>
      </>}
      <div className="activity-rows" key={filter}>
        {visible.slice(0, limit).map(item => {
          const kind = direction(item);
          const Icon = icons[kind];
          return (
            <button className="activity-item" key={item._id} data-category={item.category}
              aria-haspopup="dialog" onClick={() => setDetail(item)}>
              <Icon className="activity-icon" />
              <span className="min-w-0">
                <strong className="block truncate">{kind === "Internal" ? "Between accounts" : item.description || item.category || kind}</strong>
                <small>{kind} · {date.format(new Date(item.createdAt))}</small>
                {item.status !== "COMPLETED" && <small>{item.status}</small>}
                {unusual.includes(item._id) && <small>Unusually large transfer</small>}
              </span>
              <strong className={kind === "Received" ? "text-cyan" : ""}>
                {kind === "Sent" ? "−" : kind === "Received" ? "+" : ""}{money.format(item.amount)}
              </strong>
              <FiChevronRight aria-hidden="true" />
            </button>
          );
        })}
        {!visible.length && <p role="status" className="py-5 text-body-sm text-mute">
          {transactions.length ? "No matching transfers in your latest activity." : "Once you send or receive money, you can check its status here."}
        </p>}
      </div>
      {visible.length > limit && <button className="min-h-11 text-link text-body-sm" onClick={() => setLimit(limit + 5)}>Show more transfers</button>}
      {detail && <TransferDialog history demo={demo} transfer={detail} onClose={() => setDetail(null)} />}
    </section>
  );
}
