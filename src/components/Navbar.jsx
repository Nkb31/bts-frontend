import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FiActivity, FiArrowUpRight, FiCalendar, FiFileText, FiHome, FiInbox, FiLayers,
  FiLogOut, FiMessageSquare, FiPieChart, FiSearch, FiSend, FiSettings, FiShield, FiX,
} from "react-icons/fi";
import api from "../services/api";
import Brand from "./Brand";
import ThemeToggle from "./ThemeToggle";
import QuickNav from "./QuickNav";

const primary = [
  ["/dashboard", "Overview", FiHome],
  ["/dashboard#accounts", "Accounts", FiLayers],
  ["/plans", "Planning", FiPieChart, "budget goals savings"],
  ["/banking", "Manage", FiSettings],
];
const shortcuts = [
  ["/plans?view=activity", "Spending and activity", FiActivity, "transactions search forecast recurring"],
  ["/plans?view=statements", "Account statements", FiFileText, "pdf download read"],
  ["/banking?view=security", "Sign-in security", FiShield, "devices authenticator password"],
  ["/banking?view=accounts", "Account controls", FiLayers, "freeze unfreeze"],
  ["/banking?view=payments", "Beneficiaries and scheduled payments", FiCalendar, "payee schedule transfers"],
  ["/banking?view=disputes", "Payment disputes", FiMessageSquare],
];

function openMenu(dialog) {
  if (document.querySelector("dialog[open]")) return;
  dialog.showModal();
  dialog.querySelector("input").focus();
}

export default function Navbar({ reviewer, canSend, hasAccounts, children }) {
  const { pathname, hash } = useLocation();
  const menu = useRef(null);
  const [query, setQuery] = useState("");
  const [leaving, setLeaving] = useState(false);
  const links = [...primary];
  if (reviewer) links.push(["/reviews", "Reviews", FiInbox]);
  if (hasAccounts) links.push(["/dashboard#activity", "Activity", FiActivity]);
  const items = [...links, ...shortcuts];
  if (canSend) items.splice(2, 0, ["/dashboard#transfer-heading", "Send money", FiSend]);
  const term = query.trim().toLowerCase();
  const results = items.filter(([, label, , keywords = ""]) => (label.toLowerCase() + " " + keywords).includes(term));

  useEffect(() => {
    function shortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !event.altKey) {
        event.preventDefault();
        openMenu(menu.current);
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  async function logout() {
    setLeaving(true);
    const token = localStorage.getItem("token");
    try {
      await api.post("/api/auth/logout", {}, { headers: { Authorization: "Bearer " + token } });
    } catch {
      // Clear local auth even if the API is unavailable.
    } finally {
      try { sessionStorage.removeItem("bts.readPayments"); } catch { /* Storage unavailable. */ }
      localStorage.removeItem("token");
      window.location.assign("/login");
    }
  }

  function keyboard(event) {
    const rows = Array.from(menu.current.querySelectorAll("nav a"));
    if (!rows.length) return;
    const index = rows.indexOf(event.target);
    if (event.key === "Enter" && event.target.tagName === "INPUT") {
      event.preventDefault();
      rows[0].click();
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = index + (event.key === "ArrowDown" ? 1 : -1);
      if (next < 0) menu.current.querySelector("input").focus();
      else rows[next % rows.length].focus();
    }
  }

  const current = pathname === "/dashboard" && ["#accounts", "#activity"].includes(hash) ? pathname + hash : pathname;
  const signOut = <button type="button" className="nav-logout" onClick={logout} disabled={leaving}>
    <FiLogOut />{leaving ? "Signing out…" : "Sign out"}
  </button>;

  return <>
    <header className="bank-nav">
      <div className="container-responsive">
        <Link to="/dashboard" aria-label="BTS dashboard"><Brand /></Link>
        <nav aria-label="Primary navigation">
          {links.map(([href, label]) => <Link key={href} to={href}
            aria-current={href === current ? "page" : undefined}>{label}</Link>)}
        </nav>
        <button className="nav-search" onClick={() => openMenu(menu.current)}
          aria-label="Find a banking tool" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k">
          <FiSearch /><kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        {children}
        <ThemeToggle />
        {signOut}
      </div>
    </header>
    <QuickNav canSend={canSend} />
    <dialog ref={menu} className="tool-finder" aria-label="Find a banking tool"
      onClose={() => setQuery("")} onKeyDown={keyboard}
      onClick={e => { if (e.target === menu.current) menu.current.close(); }}>
      <div className="finder-head">
        <FiSearch />
        <input type="search" value={query} onChange={e => setQuery(e.target.value)}
          placeholder="Find a banking tool" aria-label="Search banking tools" />
        <button aria-label="Close search" onClick={() => menu.current.close()}><FiX /></button>
      </div>
      <nav aria-label="Banking shortcuts">
        {results.map(([href, label, Icon]) => <Link key={href} to={href} onClick={() => menu.current.close()}>
          <Icon /><span>{label}</span><FiArrowUpRight />
        </Link>)}
        {!results.length && <p role="status">No matches. Try “payments” or “statements”.</p>}
      </nav>
      <footer>{signOut}</footer>
    </dialog>
  </>;
}
