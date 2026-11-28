import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  ShoppingBag,
  UserRound,
  LogOut,
  Heart,
  Menu,
  X,
  ChevronDown,
  Package,
  LayoutDashboard,
  Shirt,
  Sparkles,
  ShieldAlert,
  Crown,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./CustomerNavbar.css";

export default function CustomerNavbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isCustomer = user?.role === "customer";
  const isAdmin = user?.role === "admin";

  // Lock body scroll when mobile drawer or dialog box is active
  useEffect(() => {
    if (mobileOpen || showLogoutDialog) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setAccountOpen(false);
        setMobileOpen(false);
        setShowLogoutDialog(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, showLogoutDialog]);

  // Close menus on page route changes
  useEffect(() => {
    setAccountOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  // Fetch cart count from backend
  const fetchCartCount = useCallback(async () => {
    if (!isCustomer) {
      setCartCount(0);
      localStorage.removeItem("customer_cart_count");
      return;
    }

    try {
      const response = await api.get("cart/");
      const items = Array.isArray(response.data)
        ? response.data
        : response.data?.results || [];

      const count = items.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
      );

      setCartCount(count);
      localStorage.setItem("customer_cart_count", String(count));
    } catch (error) {
      console.error("Unable to refresh cart count:", error);
    }
  }, [isCustomer]);

  useEffect(() => {
    fetchCartCount();
  }, [fetchCartCount]);

  // Listen for cart changes dispatched across components
  useEffect(() => {
    const handleCartChange = (event) => {
      const eventCount = event.detail?.count;
      if (eventCount !== undefined && eventCount !== null) {
        const count = Number(eventCount);
        setCartCount(count);
        localStorage.setItem("customer_cart_count", String(count));
      }
      fetchCartCount();
    };

    window.addEventListener("customerCartChanged", handleCartChange);
    return () => {
      window.removeEventListener("customerCartChanged", handleCartChange);
    };
  }, [fetchCartCount]);

  // Fetch wishlist count
  useEffect(() => {
    let active = true;

    const fetchWishlistCount = async () => {
      if (!isCustomer) {
        setWishlistCount(0);
        localStorage.removeItem("customer_wishlist_count");
        return;
      }

      try {
        const response = await api.get("wishlist/");
        const items = Array.isArray(response.data)
          ? response.data
          : response.data?.results || [];

        if (!active) return;

        const count = items.length;
        setWishlistCount(count);
        localStorage.setItem("customer_wishlist_count", String(count));
      } catch (error) {
        console.error("Unable to refresh wishlist count:", error);
      }
    };

    fetchWishlistCount();

    return () => {
      active = false;
    };
  }, [isCustomer]);

  // Listen for wishlist changes
  useEffect(() => {
    const handleWishlistChange = (event) => {
      const eventCount = event.detail?.count;
      if (eventCount !== undefined && eventCount !== null) {
        setWishlistCount(Number(eventCount));
      } else {
        setWishlistCount(
          Number(localStorage.getItem("customer_wishlist_count") || 0)
        );
      }
    };

    window.addEventListener("customerWishlistChanged", handleWishlistChange);
    return () => {
      window.removeEventListener("customerWishlistChanged", handleWishlistChange);
    };
  }, []);

  const closeMenus = () => {
    setMobileOpen(false);
    setAccountOpen(false);
  };

  const triggerLogoutConfirm = () => {
    setAccountOpen(false);
    setMobileOpen(false);
    setShowLogoutDialog(true);
  };

  const confirmLogout = async () => {
    try {
      setIsLoggingOut(true);
      await logout();
      setShowLogoutDialog(false);
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <>
      <header className="luxe-header">
        {/* Top Gold Ticker Bar */}
        <div className="luxe-top-ticker">
          <div className="luxe-ticker-inner">
            <span className="ticker-badge">
              <Sparkles size={12} /> ÉLAN BOYS HAUTE ATELIER
            </span>
            <p>
              NEW DROP: Handcrafted Oxford & Linen Boys Shirts | Complimentary Express Shipping Over $75
            </p>
          </div>
        </div>

        {/* Main Navigation Bar */}
        <div className="luxe-navbar-main">
          <div className="luxe-navbar-inner">
            {/* Brand Logo Lockup */}
            <Link to="/" className="luxe-brand-logo" onClick={closeMenus}>
              <div className="luxe-crest-wrap">
                <Shirt size={22} className="crest-icon" />
              </div>
              <div className="luxe-brand-copy">
                <span className="luxe-brand-name">ÉLAN</span>
                <span className="luxe-brand-tagline">BOYS SHIRTMAKER</span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="luxe-nav-links" aria-label="Main navigation">
              <NavLink
                to="/"
                end
                className={({ isActive }) => (isActive ? "luxe-nav-item active" : "luxe-nav-item")}
              >
                HOME
              </NavLink>

              <NavLink
                to="/shop"
                className={({ isActive }) => (isActive ? "luxe-nav-item active" : "luxe-nav-item")}
              >
                SHIRT COLLECTIONS
              </NavLink>

              <Link to="/#collections" className="luxe-nav-item">
                ATELIER STYLES
              </Link>

              {isCustomer && (
                <NavLink
                  to="/my-orders"
                  className={({ isActive }) => (isActive ? "luxe-nav-item active" : "luxe-nav-item")}
                >
                  MY ORDERS
                </NavLink>
              )}

              {isAdmin && (
                <NavLink
                  to="/admin/dashboard"
                  className={({ isActive }) => (isActive ? "luxe-nav-item active admin-pill" : "luxe-nav-item admin-pill")}
                >
                  <LayoutDashboard size={14} />
                  ADMIN
                </NavLink>
              )}
            </nav>

            {/* Action Bar (Wishlist, Account, Cart, Mobile Toggle) */}
            <div className="luxe-actions-cluster">
              {/* Wishlist Icon */}
              {isCustomer && (
                <Link
                  to="/wishlist"
                  className="luxe-action-btn"
                  aria-label={`Wishlist with ${wishlistCount} items`}
                  title="Wishlist"
                  onClick={closeMenus}
                >
                  <Heart
                    size={20}
                    strokeWidth={1.8}
                    className={wishlistCount > 0 ? "icon-heart active" : "icon-heart"}
                  />
                  {wishlistCount > 0 && (
                    <span className="luxe-gold-pill">
                      {wishlistCount > 99 ? "99+" : wishlistCount}
                    </span>
                  )}
                </Link>
              )}

              {/* User Account Button & Dropdown */}
              {user ? (
                <div className="luxe-account-wrapper">
                  <button
                    type="button"
                    className={`luxe-account-trigger ${accountOpen ? "is-expanded" : ""}`}
                    onClick={() => setAccountOpen((prev) => !prev)}
                    aria-expanded={accountOpen}
                  >
                    <div className="luxe-avatar-circle">
                      {(user.username || "U").charAt(0).toUpperCase()}
                    </div>
                    <span className="luxe-account-name">
                      {isAdmin ? "Admin" : user.username || "Account"}
                    </span>
                    <ChevronDown size={14} className={`luxe-chevron ${accountOpen ? "rotated" : ""}`} />
                  </button>

                  {accountOpen && (
                    <div className="luxe-dropdown-card">
                      <div className="luxe-dropdown-header">
                        <div className="vip-badge-row">
                          <Crown size={12} />
                          <span>{isAdmin ? "MASTER ADMIN" : "ÉLAN GOLD CLUB"}</span>
                        </div>
                        <strong className="vip-user-title">
                          {user.username || "Valued Customer"}
                        </strong>
                      </div>

                      <div className="luxe-dropdown-items">
                        {isCustomer ? (
                          <>
                            <Link to="/profile" onClick={closeMenus} className="luxe-menu-link">
                              <UserRound size={16} />
                              <span>My Profile</span>
                            </Link>

                            <Link to="/my-orders" onClick={closeMenus} className="luxe-menu-link">
                              <Package size={16} />
                              <span>My Orders</span>
                            </Link>

                            <Link to="/wishlist" onClick={closeMenus} className="luxe-menu-link">
                              <Heart size={16} />
                              <span>Saved Shirts</span>
                              {wishlistCount > 0 && <span className="menu-count-gold">{wishlistCount}</span>}
                            </Link>
                          </>
                        ) : (
                          <Link to="/admin/dashboard" onClick={closeMenus} className="luxe-menu-link">
                            <LayoutDashboard size={16} />
                            <span>Dashboard</span>
                          </Link>
                        )}

                        <button
                          type="button"
                          className="luxe-menu-link logout-option"
                          onClick={triggerLogoutConfirm}
                        >
                          <LogOut size={16} />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link to="/login" className="luxe-signin-pill" onClick={closeMenus}>
                  <UserRound size={16} />
                  <span>SIGN IN</span>
                </Link>
              )}

              {/* Shopping Bag Button */}
              <Link
                to="/cart"
                className="luxe-action-btn bag-btn"
                aria-label={`Shopping bag with ${cartCount} items`}
                title="Bag"
                onClick={closeMenus}
              >
                <ShoppingBag size={21} strokeWidth={1.8} />
                {cartCount > 0 && (
                  <span className="luxe-gold-pill cart-count">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>

              {/* Mobile Hamburger Toggle */}
              <button
                type="button"
                className="luxe-mobile-burger"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* RESPONSIVE MOBILE ATELIER DRAWER                        */}
        {/* ======================================================== */}
        {mobileOpen && (
          <div className="luxe-drawer-backdrop" onClick={closeMenus}>
            <div
              className="luxe-drawer-panel"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="luxe-drawer-top">
                <div className="drawer-brand-lockup">
                  <Shirt size={20} className="drawer-crest" />
                  <span>ÉLAN BOYS</span>
                </div>
                <button type="button" onClick={closeMenus} className="drawer-close-btn" aria-label="Close menu">
                  <X size={22} />
                </button>
              </div>

              {user && (
                <div className="luxe-drawer-userbox">
                  <div className="luxe-avatar-circle">
                    {(user.username || "U").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <strong>{user.username || "Member"}</strong>
                    <span className="drawer-subtext">
                      {isAdmin ? "Administrator" : "Gold Tier Member"}
                    </span>
                  </div>
                </div>
              )}

              <nav className="luxe-drawer-nav" aria-label="Mobile navigation">
                <NavLink to="/" end onClick={closeMenus} className="drawer-nav-item">
                  Home
                </NavLink>

                <NavLink to="/shop" onClick={closeMenus} className="drawer-nav-item">
                  All Shirts & Apparel
                </NavLink>

                <Link to="/#collections" onClick={closeMenus} className="drawer-nav-item">
                  Collections & Lookbook
                </Link>

                {isCustomer && (
                  <>
                    <NavLink to="/my-orders" onClick={closeMenus} className="drawer-nav-item">
                      <Package size={17} /> My Orders
                    </NavLink>
                    <NavLink to="/wishlist" onClick={closeMenus} className="drawer-nav-item">
                      <Heart size={17} /> Wishlist ({wishlistCount})
                    </NavLink>
                    <NavLink to="/profile" onClick={closeMenus} className="drawer-nav-item">
                      <UserRound size={17} /> Profile
                    </NavLink>
                  </>
                )}

                {isAdmin && (
                  <NavLink to="/admin/dashboard" onClick={closeMenus} className="drawer-nav-item">
                    <LayoutDashboard size={17} /> Admin Dashboard
                  </NavLink>
                )}
              </nav>

              <div className="luxe-drawer-bottom">
                {user ? (
                  <button
                    type="button"
                    className="drawer-logout-action"
                    onClick={triggerLogoutConfirm}
                  >
                    <LogOut size={17} />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <Link to="/login" onClick={closeMenus} className="drawer-signin-gold">
                    <UserRound size={18} />
                    <span>Sign In / Register</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ======================================================== */}
      {/* SIGN OUT CONFIRMATION DIALOG MESSAGE BOX MODAL           */}
      {/* ======================================================== */}
      {showLogoutDialog && (
        <div
          className="luxe-dialog-backdrop"
          onClick={() => !isLoggingOut && setShowLogoutDialog(false)}
        >
          <div
            className="luxe-dialog-box"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="luxe-logout-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="luxe-dialog-crest">
              <ShieldAlert size={28} />
            </div>

            <h3 id="luxe-logout-title">Sign Out of ÉLAN?</h3>
            <p className="luxe-dialog-paragraph">
              You will need to sign back in to access your boys' shirt orders, tailoring preferences, and saved items.
            </p>

            <div className="luxe-dialog-actions">
              <button
                type="button"
                className="luxe-btn-dismiss"
                onClick={() => setShowLogoutDialog(false)}
                disabled={isLoggingOut}
              >
                Keep Signed In
              </button>

              <button
                type="button"
                className="luxe-btn-confirm-gold"
                onClick={confirmLogout}
                disabled={isLoggingOut}
              >
                <LogOut size={16} />
                <span>{isLoggingOut ? "Signing Out..." : "Yes, Sign Out"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
