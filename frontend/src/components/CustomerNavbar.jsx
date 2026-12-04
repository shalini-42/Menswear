import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Search, User, Heart, ShoppingBag, Menu, X, ChevronDown, ArrowRight, LogOut } from "lucide-react";
import api, { publicApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./CustomerNavbar.css";

const normalizeCategory = (value) => String(value || "").toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const resolveCategoryUrl = (targetType, categories = []) => {
  const aliases = {
    shirts: ["shirts", "premium-men-s-shirts", "men-shirts"],
    tshirts: ["t-shirts", "tshirts", "premium-men-s-t-shirts"],
    "t-shirts": ["t-shirts", "tshirts", "premium-men-s-t-shirts"],
    jeans: ["jeans", "men-jeans"], trousers: ["trousers", "men-trousers"],
    jackets: ["jackets", "men-jackets"], perfumes: ["perfumes", "luxury-perfumes"],
    fragrances: ["fragrances", "signature-fragrances"], exclusive: ["exclusive", "exclusive-collections"],
  };
  const candidates = aliases[normalizeCategory(targetType)] || [normalizeCategory(targetType)];
  const category = categories.find((item) => [item.slug, item.name, item.title].map(normalizeCategory).some((value) => candidates.includes(value)));
  const identifier = category?.slug || category?.id;
  return identifier != null ? `/shop?category=${encodeURIComponent(identifier)}` : "/shop";
};

const ROUTES = {
  home: "/", shop: "/shop", login: "/login", profile: "/profile", orders: "/orders",
  wishlist: "/wishlist", cart: "/cart", settings: null, newArrivals: "/shop?sort=newest",
  search: (query) => `/shop?search=${encodeURIComponent(query)}`,
  category: (category) => `/shop?category=${encodeURIComponent(category.slug || category.id)}`,
  product: (product) => `/product/${product.slug || product.id}`,
};

const CATEGORIES_ENDPOINT = "categories/";
const PRODUCTS_ENDPOINT = "products/";
const STORAGE = { access: "access_token", refresh: "refresh_token", role: "user_role", cartCount: "customer_cart_count", wishlistCount: "customer_wishlist_count" };
const EVENTS = { cart: "customerCartChanged", wishlist: "customerWishlistChanged", auth: "customerAuthChanged" };
const USERNAME_KEYS = ["username", "user", "customer", "user_data", "customer_name"];
const CUSTOMER_ROLE = "customer";
const client = publicApi || api;

const toList = (data) => Array.isArray(data) ? data : (data?.results || data?.categories || data?.data || []);
const readCount = (key) => {
  const count = parseInt(localStorage.getItem(key) || "0", 10);
  return Number.isFinite(count) && count > 0 ? count : 0;
};
function readAuth(profile = null) {
  const token = localStorage.getItem(STORAGE.access);
  const role = profile?.role || localStorage.getItem(STORAGE.role);
  if (!token || role !== CUSTOMER_ROLE) return { loggedIn: false, name: "" };
  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ").trim();
  const name = profile?.username || fullName || profile?.name || profile?.email?.split("@")[0] || "";
  return { loggedIn: true, name: String(name) };
}
const productImage = (product) => {
  const images = Array.isArray(product?.images) ? product.images : [];
  const primary = images.find((item) => item?.is_primary);
  const first = images[0];
  return (typeof primary === "string" ? primary : primary?.image) || (typeof first === "string" ? first : first?.image) || product?.image || product?.thumbnail || "";
};
const productPrice = (product) => product.discount_price || product.sale_price || product.price;
const groupOf = (category) => {
  const value = `${category.name || category.title || ""} ${category.slug || ""}`.toLowerCase();
  if (/exclusive|limited|collection/.test(value)) return "exclusive";
  if (/perfume|parfum|fragrance|scent|cologne|eau/.test(value)) return "fragrance";
  return "wear";
};

export default function CustomerNavbar({ onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isHome = location.pathname === ROUTES.home;

  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroup, setMobileGroup] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState(null);
  const [auth, setAuth] = useState(readAuth);
  const [cartCount, setCartCount] = useState(() => readCount(STORAGE.cartCount));
  const [wishCount, setWishCount] = useState(() => readCount(STORAGE.wishlistCount));
  const [bump, setBump] = useState({ cart: 0, wish: 0 });

  const navRef = useRef(null);
  const searchRef = useRef(null);
  const searchPanelRef = useRef(null);
  const closeTimer = useRef(null);

  useEffect(() => {
    let alive = true;
    client.get(CATEGORIES_ENDPOINT).then((response) => {
      if (alive) setCategories(toList(response.data));
    }).catch((error) => console.warn("Navbar: categories unavailable", error));
    return () => { alive = false; };
  }, []);

  const groups = useMemo(() => {
    const result = { wear: [], fragrance: [], exclusive: [] };
    categories.forEach((category) => result[groupOf(category)].push(category));
    return result;
  }, [categories]);
  const fragranceLink = groups.fragrance[0] ? ROUTES.category(groups.fragrance[0]) : ROUTES.shop;
  const exclusiveLink = groups.exclusive[0] ? ROUTES.category(groups.exclusive[0]) : ROUTES.shop;

  const syncAuth = useCallback(() => {
    const next = readAuth(user);
    setAuth(next);
    if (!next.loggedIn) {
      setCartCount(readCount(STORAGE.cartCount));
      setWishCount(readCount(STORAGE.wishlistCount));
    }
  }, [user]);

  useEffect(() => {
    const pickCount = (event, key) => typeof event?.detail?.count === "number" ? Math.max(0, event.detail.count) : readCount(key);
    const onCart = (event) => {
      setCartCount(pickCount(event, STORAGE.cartCount));
      setBump((previous) => ({ ...previous, cart: previous.cart + 1 }));
    };
    const onWishlist = (event) => {
      setWishCount(pickCount(event, STORAGE.wishlistCount));
      setBump((previous) => ({ ...previous, wish: previous.wish + 1 }));
    };
    const onStorage = (event) => {
      if (event.key === STORAGE.cartCount) setCartCount(readCount(STORAGE.cartCount));
      if (event.key === STORAGE.wishlistCount) setWishCount(readCount(STORAGE.wishlistCount));
      if ([STORAGE.access, STORAGE.role, ...USERNAME_KEYS].includes(event.key)) syncAuth();
    };
    window.addEventListener(EVENTS.cart, onCart);
    window.addEventListener(EVENTS.wishlist, onWishlist);
    window.addEventListener(EVENTS.auth, syncAuth);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENTS.cart, onCart);
      window.removeEventListener(EVENTS.wishlist, onWishlist);
      window.removeEventListener(EVENTS.auth, syncAuth);
      window.removeEventListener("storage", onStorage);
    };
  }, [syncAuth]);

  useEffect(() => {
    syncAuth();
    setMenu(null);
    setMobileOpen(false);
    setSearchOpen(false);
    setQuery("");
  }, [location.pathname, location.search, syncAuth]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") {
        setMenu(null); setMobileOpen(false); setSearchOpen(false);
      }
    };
    const onDown = (event) => {
      const insideNav = navRef.current?.contains(event.target);
      const insideSearch = searchPanelRef.current?.contains(event.target);
      if (!insideNav && !insideSearch) { setMenu(null); setSearchOpen(false); }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, []);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const focusTimer = window.setTimeout(() => searchRef.current?.focus(), 60);
    if (products === null) {
      client.get(PRODUCTS_ENDPOINT).then((response) => setProducts(toList(response.data))).catch(() => setProducts([]));
    }
    return () => window.clearTimeout(focusTimer);
  }, [searchOpen, products]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (term.length < 2 || !products) return [];
    return products.filter((product) => {
      const category = typeof product.category === "object" ? product.category?.name || product.category?.title : "";
      return [product.name, category, product.description].filter(Boolean).join(" ").toLowerCase().includes(term);
    }).slice(0, 6);
  }, [query, products]);

  const openMenu = (name) => { clearTimeout(closeTimer.current); setMenu(name); };
  const closeMenuSoon = () => { closeTimer.current = setTimeout(() => setMenu(null), 160); };
  const go = (destination) => { setMenu(null); setMobileOpen(false); setSearchOpen(false); navigate(destination); };
  const submitSearch = (event) => {
    event.preventDefault();
    const searchTerm = query.trim();
    if (!searchTerm) return;
    setQuery("");
    go(ROUTES.search(searchTerm));
  };
  const handleAccountClick = () => {
    if (!auth.loggedIn) { go(ROUTES.login); return; }
    setMenu((current) => current === "account" ? null : "account");
  };
  const handleLogout = async () => {
    setMenu(null); setMobileOpen(false);
    if (typeof onLogout === "function") await onLogout();
    else [STORAGE.access, STORAGE.refresh, STORAGE.role, STORAGE.cartCount, STORAGE.wishlistCount].forEach((key) => localStorage.removeItem(key));
    window.dispatchEvent(new Event(EVENTS.auth));
    window.dispatchEvent(new CustomEvent(EVENTS.cart, { detail: { count: 0 } }));
    window.dispatchEvent(new CustomEvent(EVENTS.wishlist, { detail: { count: 0 } }));
    syncAuth();
    navigate(ROUTES.home);
  };

  const transparent = isHome && !scrolled && !mobileOpen;
  const shortName = auth.name.length > 12 ? `${auth.name.slice(0, 11)}…` : auth.name;
  const showCounts = auth.loggedIn || cartCount > 0 || wishCount > 0;
  const accountLinks = [
    { label: "My Profile", to: ROUTES.profile }, { label: "My Orders", to: ROUTES.orders },
    { label: "My Wishlist", to: ROUTES.wishlist }, ROUTES.settings && { label: "Account Settings", to: ROUTES.settings },
  ].filter(Boolean);

  const CatColumn = ({ title, items }) => !items.length ? null : (
    <div className="enav-mega-col">
      <p className="enav-mega-title">{title}</p>
      <ul>{items.map((category) => (
        <li key={category.id ?? category.slug}>
          <button type="button" onClick={() => go(ROUTES.category(category))}>
            {(category.image || category.thumbnail) && <img src={category.image || category.thumbnail} alt="" loading="lazy" />}
            <span>{category.name || category.title}</span>
          </button>
        </li>
      ))}</ul>
    </div>
  );
  const Badge = ({ count, itemKey }) => !showCounts || count <= 0 ? null : (
    <span key={itemKey} className="enav-badge" aria-hidden="true">{count > 99 ? "99+" : count}</span>
  );

  return <>
    <header ref={navRef} className={`enav ${transparent ? "is-transparent" : "is-solid"} ${isHome ? "on-home" : ""}`}>
      <div className="enav-inner">
        <Link to={ROUTES.home} className="enav-brand" aria-label="ÉLAN home">
          <span className="enav-wordmark">ÉLAN</span><span className="enav-sub">Menswear &amp; Parfumerie</span>
        </Link>

        <nav className="enav-links" aria-label="Main navigation">
          <NavLink to={ROUTES.home} end className="enav-link">Home</NavLink>
          <div className="enav-item" onMouseEnter={() => openMenu("shop")} onMouseLeave={closeMenuSoon}>
            <button type="button" className={`enav-link ${menu === "shop" || location.pathname.startsWith(ROUTES.shop) ? "is-open" : ""}`} aria-expanded={menu === "shop"} onClick={() => go(ROUTES.shop)} onFocus={() => openMenu("shop")}>
              Shop <ChevronDown size={12} strokeWidth={1.5} />
            </button>
            {menu === "shop" && <div className="enav-mega" role="menu">
              <div className="enav-mega-grid">
                <CatColumn title="Menswear" items={groups.wear} />
                <CatColumn title="Parfumerie" items={groups.fragrance} />
                <CatColumn title="Exclusive" items={groups.exclusive} />
                <div className="enav-mega-col enav-mega-cta">
                  <p className="enav-mega-title">The Boutique</p>
                  <button type="button" onClick={() => go(ROUTES.shop)}>View all pieces <ArrowRight size={14} /></button>
                  <button type="button" onClick={() => go(ROUTES.newArrivals)}>New arrivals <ArrowRight size={14} /></button>
                </div>
              </div>
              {!categories.length && <p className="enav-mega-empty">Collections are loading…</p>}
            </div>}
          </div>
          <div className="enav-item" onMouseEnter={() => openMenu("collections")} onMouseLeave={closeMenuSoon}>
            <button type="button" className={`enav-link ${menu === "collections" ? "is-open" : ""}`} aria-expanded={menu === "collections"} onClick={() => setMenu((current) => current === "collections" ? null : "collections")}>
              Collections <ChevronDown size={12} strokeWidth={1.5} />
            </button>
            {menu === "collections" && <div className="enav-drop" role="menu">
              {categories.map((category) => <button key={category.id ?? category.slug} type="button" onClick={() => go(ROUTES.category(category))}>{category.name || category.title}</button>)}
              {!categories.length && <span className="enav-drop-empty">No collections yet</span>}
            </div>}
          </div>
          <Link to={ROUTES.newArrivals} className="enav-link">New Arrivals</Link>
          <Link to={fragranceLink} className="enav-link">Fragrance</Link>
          <Link to={exclusiveLink} className="enav-link">Exclusive</Link>
        </nav>

        <div className="enav-actions">
          <button type="button" className={`enav-icon enav-search-trigger ${searchOpen ? "is-active" : ""}`} aria-label={searchOpen ? "Close search" : "Search"} aria-expanded={searchOpen} aria-controls="enav-search-panel" onClick={() => { setSearchOpen((open) => !open); setMenu(null); }}>
            {searchOpen ? <X size={19} strokeWidth={1.3} /> : <Search size={19} strokeWidth={1.3} />}
          </button>

          {searchOpen && <div ref={searchPanelRef} id="enav-search-panel" className="enav-search" role="dialog" aria-label="Search products">
            <form id="enav-search-form" onSubmit={submitSearch} className="enav-search-form">
              <Search size={18} strokeWidth={1.5} />
              <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search shirts, jeans, perfumes..." aria-label="Search products" autoComplete="off" />
              {query && <button type="button" aria-label="Clear search" onClick={() => { setQuery(""); searchRef.current?.focus(); }}><X size={16} /></button>}
              <button type="submit" aria-label="Submit search"><ArrowRight size={18} /></button>
            </form>
            {query.trim().length >= 2 ? <div className="enav-search-results">
              {products === null && <p className="enav-search-note">Searching the boutique…</p>}
              {products && results.length === 0 && <p className="enav-search-note">No pieces match “{query.trim()}”.</p>}
              {results.map((product) => <button key={product.id} type="button" className="enav-result" onClick={() => { setSearchOpen(false); setQuery(""); go(ROUTES.product(product)); }}>
                {productImage(product) ? <img src={productImage(product)} alt={product.name || "Product"} loading="lazy" /> : <span className="enav-result-ph" />}
                <span className="enav-result-name">{product.name}</span>
                {productPrice(product) != null && <span className="enav-result-price">₹{productPrice(product)}</span>}
              </button>)}
              {results.length > 0 && <button type="submit" form="enav-search-form" className="enav-result-all">View all results <ArrowRight size={14} /></button>}
            </div> : <div className="enav-search-suggestions">
              <p>POPULAR CATEGORIES</p>
              <div className="enav-search-chips">{categories.slice(0, 8).map((category) => <button key={category.id ?? category.slug} type="button" onClick={() => { setSearchOpen(false); setQuery(""); go(ROUTES.category(category)); }}>{category.name || category.title}</button>)}</div>
            </div>}
          </div>}

          <div className="enav-item enav-account">
            <button type="button" className="enav-icon enav-user" aria-label={auth.loggedIn ? `Account: ${auth.name}` : "Sign in"} aria-expanded={menu === "account"} onClick={handleAccountClick}>
              <User size={18} strokeWidth={1.3} />{auth.loggedIn && auth.name && <span className="enav-username">{shortName}</span>}
            </button>
            {auth.loggedIn && menu === "account" && <div className="enav-drop enav-drop-right" role="menu">
              <p className="enav-welcome">Welcome, <em>{auth.name}</em></p>
              {accountLinks.map((link) => <button key={link.to} type="button" onClick={() => go(link.to)}>{link.label}</button>)}
              <button type="button" className="enav-signout" onClick={handleLogout}><LogOut size={14} /> Sign Out</button>
            </div>}
          </div>
          <Link to={ROUTES.wishlist} className="enav-icon enav-hide-sm" aria-label={`Wishlist, ${wishCount} items`}><Heart size={18} strokeWidth={1.3} /><Badge count={wishCount} itemKey={`w${bump.wish}`} /></Link>
          <Link to={ROUTES.cart} className="enav-icon" aria-label={`Shopping bag, ${cartCount} items`}><ShoppingBag size={18} strokeWidth={1.3} /><Badge count={cartCount} itemKey={`c${bump.cart}`} /></Link>
          <button type="button" className="enav-icon enav-burger" aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} onClick={() => { setMobileOpen((open) => !open); setSearchOpen(false); }}>
            {mobileOpen ? <X size={20} strokeWidth={1.3} /> : <Menu size={20} strokeWidth={1.3} />}
          </button>
        </div>
      </div>
    </header>

    <div className={`enav-scrim ${mobileOpen ? "is-open" : ""}`} onClick={() => setMobileOpen(false)} />
    <aside className={`enav-drawer ${mobileOpen ? "is-open" : ""}`} aria-hidden={!mobileOpen}>
      <button type="button" className="enav-drawer-close" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X size={22} strokeWidth={1.2} /></button>
      <div className="enav-drawer-head">{auth.loggedIn ? <p className="enav-welcome">Welcome, <em>{auth.name || "back"}</em></p> : <button type="button" className="enav-drawer-login" onClick={() => go(ROUTES.login)}><User size={16} /> Sign in</button>}</div>
      <nav className="enav-drawer-nav" aria-label="Mobile navigation">
        <button type="button" onClick={() => go(ROUTES.home)}>Home</button>
        <button type="button" onClick={() => go(ROUTES.shop)}>Shop</button>
        <button type="button" onClick={() => go(ROUTES.newArrivals)}>New Arrivals</button>
        <button type="button" onClick={() => go(fragranceLink)}>Fragrance</button>
        <button type="button" onClick={() => go(exclusiveLink)}>Exclusive</button>
        <p className="enav-drawer-label">Collections</p>
        {[ ["wear", "Menswear"], ["fragrance", "Parfumerie"], ["exclusive", "Exclusive"] ].map(([key, label]) => groups[key].length ? <div key={key} className="enav-drawer-group">
          <button type="button" aria-expanded={mobileGroup === key} onClick={() => setMobileGroup((current) => current === key ? null : key)}>{label}<ChevronDown size={14} strokeWidth={1.4} className={mobileGroup === key ? "rot" : ""} /></button>
          <div className={`enav-drawer-sub ${mobileGroup === key ? "is-open" : ""}`}>{groups[key].map((category) => <button key={category.id ?? category.slug} type="button" onClick={() => go(ROUTES.category(category))}>{category.name || category.title}</button>)}</div>
        </div> : null)}
      </nav>
      <div className="enav-drawer-foot">
        <button type="button" onClick={() => go(ROUTES.wishlist)}><Heart size={16} /> Wishlist {showCounts && wishCount > 0 && <span>({wishCount})</span>}</button>
        <button type="button" onClick={() => go(ROUTES.cart)}><ShoppingBag size={16} /> Bag {showCounts && cartCount > 0 && <span>({cartCount})</span>}</button>
        {auth.loggedIn && <>
          <button type="button" onClick={() => go(ROUTES.profile)}>My Profile</button>
          <button type="button" onClick={() => go(ROUTES.orders)}>My Orders</button>
          <button type="button" className="enav-signout" onClick={handleLogout}><LogOut size={16} /> Sign Out</button>
        </>}
      </div>
    </aside>

    {!isHome && <div className="enav-spacer" aria-hidden="true" />}
  </>;
}
