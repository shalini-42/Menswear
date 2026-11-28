import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Tags,
  Layers,
  ShoppingBag,
  Users,
  Star,
  Settings,
  ExternalLink,
  ArrowUpRight,
  LogOut,
  Menu,
  X,
  Plus,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import "./AdminDashboard.css";

const items = [
  { name: "Categories", description: "Manage product categories", icon: Tags, path: "/admin/categories" },
  { name: "Subcategories", description: "Organize your collections", icon: Layers, path: "/admin/subcategories" },
  { name: "Products", description: "Manage products and images", icon: Package, path: "/admin/products" },
  { name: "Orders", description: "Manage customer orders", icon: ShoppingBag, path: "/admin/orders" },
  { name: "Customers", description: "View customer accounts", icon: Users, path: "/admin/customers" },
  { name: "Reviews", description: "Moderate customer feedback", icon: Star, path: "/admin/reviews" },
  { name: "Settings", description: "Configure your store", icon: Settings, path: "/admin/settings" },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const username = user?.username || "Administrator";
  const initial = username.charAt(0).toUpperCase();
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  /* UI-only: Escape key and page scroll lock */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (signOutOpen) setSignOutOpen(false);
      else setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [signOutOpen]);

  useEffect(() => {
    document.body.style.overflow = menuOpen || signOutOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen, signOutOpen]);

  return (
    <div className="ad-layout">
      {/* MOBILE TOP BAR */}
      <header className="ad-mobilebar">
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu">
          <Menu size={22} />
        </button>
        <Link to="/" className="ad-brand">ÉLAN<em>.</em></Link>
        <span className="ad-avatar" aria-hidden="true">{initial}</span>
      </header>

      {/* SIDEBAR / DRAWER */}
      {menuOpen && <div className="ad-scrim" onClick={() => setMenuOpen(false)} />}

      <aside className={`ad-sidebar ${menuOpen ? "is-open" : ""}`} aria-label="Admin navigation">
        <div className="ad-sidebar__head">
          <Link to="/" className="ad-brand">ÉLAN<em>.</em></Link>
          <button type="button" className="ad-sidebar__close" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <span className="ad-sidebar__label">Management</span>

        <nav className="ad-nav">
          <Link to="/admin/dashboard" className="is-active" onClick={() => setMenuOpen(false)}>
            <LayoutDashboard size={18} /> Dashboard
          </Link>

          {items.map((item) => (
            <Link to={item.path} key={item.name} onClick={() => setMenuOpen(false)}>
              <item.icon size={18} /> {item.name}
            </Link>
          ))}
        </nav>

        <div className="ad-sidebar__foot">
          <Link to="/" className="ad-store-link">
            View store <ExternalLink size={14} />
          </Link>

          <button type="button" className="ad-logout" onClick={() => setSignOutOpen(true)}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="ad-main">
        <header className="ad-topbar">
          <div>
            <span className="ad-label">ÉLAN / Administration</span>
            <h1>Store overview</h1>
          </div>

          <div className="ad-user">
            <span>
              <small>Signed in as</small>
              <strong>{username}</strong>
            </span>
            <span className="ad-avatar">{initial}</span>
          </div>
        </header>

        {/* WELCOME */}
        <section className="ad-welcome">
          <div className="ad-welcome__glow" />
          <div className="ad-welcome__copy">
            <span className="ad-label ad-label--gold">{getGreeting()} · {today}</span>
            <h2>Manage your store <br />with confidence.</h2>
            <p>Your management workspace is ready. Select a section to get started.</p>

            <div className="ad-welcome__actions">
              <Link to="/admin/products" className="ad-btn ad-btn--gold">
                <Plus size={17} /> Manage products
              </Link>
              <Link to="/" className="ad-btn ad-btn--ghost">
                View store <ExternalLink size={15} />
              </Link>
            </div>
          </div>
          <span className="ad-welcome__mark" aria-hidden="true">É</span>
        </section>

        {/* MODULES */}
        <div className="ad-sectionhead">
          <div>
            <span className="ad-label">Quick access</span>
            <h3>Your workspace</h3>
          </div>
        </div>

        <section className="ad-grid">
          {items.map((item) => (
            <Link to={item.path} className="ad-module" key={item.name}>
              <span className="ad-module__icon"><item.icon size={22} strokeWidth={1.6} /></span>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <span className="ad-module__cta">
                Open module <ArrowUpRight size={15} />
              </span>
            </Link>
          ))}
        </section>
      </main>

      {/* SIGN OUT CONFIRMATION */}
      {signOutOpen && (
        <div
          className="ad-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSignOutOpen(false);
          }}
        >
          <section className="ad-confirm" role="alertdialog" aria-modal="true" aria-labelledby="ad-signout-title">
            <span className="ad-confirm__icon"><LogOut size={24} /></span>
            <span className="ad-label">Account</span>
            <h2 id="ad-signout-title">Sign out of administration?</h2>
            <p>You will need to sign in again to manage your store.</p>

            <div className="ad-confirm__actions">
              <button type="button" className="ad-btn ad-btn--outline" onClick={() => setSignOutOpen(false)} autoFocus>
                Stay signed in
              </button>
              <button type="button" className="ad-btn ad-btn--gold" onClick={logout}>
                Yes, sign out
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
