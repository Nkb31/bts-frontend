import { FiHome, FiLayers, FiSend, FiPieChart, FiSettings } from "react-icons/fi";
import { Link, NavLink, useLocation } from "react-router-dom";

export default function QuickNav({ canSend }) {
  const { pathname, hash } = useLocation();
  const dashboard = pathname === "/dashboard";
  return (
    <nav className="bottom-nav" aria-label="Quick navigation">
      <Link to="/dashboard" aria-current={dashboard && (!hash || hash === "#overview") ? "page" : undefined}><FiHome />Home</Link>
      <Link to="/dashboard#accounts" aria-current={dashboard && hash === "#accounts" ? "location" : undefined}><FiLayers />Accounts</Link>
      {canSend && <Link to="/dashboard#transfer-heading"><FiSend />Send</Link>}
      <NavLink to="/plans"><FiPieChart />Planning</NavLink>
      <NavLink to="/banking"><FiSettings />Manage</NavLink>
    </nav>
  );
}
