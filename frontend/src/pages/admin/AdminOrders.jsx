import { useCallback, useEffect, useMemo, useState } from "react";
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
  Search,
  RefreshCw,
  Eye,
  Pencil,
  X,
  CalendarDays,
  Truck,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  Clock,
  AlertCircle,
  IndianRupee,
  ExternalLink,
  LogOut,
  Menu,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "./AdminOrders.css";

const NAV_ITEMS = [
  { name: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Categories", path: "/admin/categories", icon: Tags },
  { name: "Subcategories", path: "/admin/subcategories", icon: Layers },
  { name: "Products", path: "/admin/products", icon: Package },
  { name: "Orders", path: "/admin/orders", icon: ShoppingBag },
  { name: "Customers", path: "/admin/customers", icon: Users },
  { name: "Reviews", path: "/admin/reviews", icon: Star },
  { name: "Settings", path: "/admin/settings", icon: Settings },
];

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
];

const EMPTY_EDIT_FORM = {
  status: "pending",
  payment_status: "pending",
  tracking_number: "",
  estimated_delivery_date: "",
};

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.orders)) return data.orders;
  return [];
}

function getErrorMessage(error) {
  const data = error.response?.data;

  if (!data) {
    return error.message || "Something went wrong. Please try again.";
  }

  if (typeof data === "string") return data;
  if (data.detail) return data.detail;

  return Object.entries(data)
    .map(([field, messages]) => {
      const message = Array.isArray(messages)
        ? messages.join(", ")
        : String(messages);

      return `${field}: ${message}`;
    })
    .join(" | ");
}

function formatPrice(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value) {
  if (!value) return "Not set";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getDateInputValue(value) {
  if (!value) return "";

  // DateField values are already YYYY-MM-DD.
  return String(value).slice(0, 10);
}

function getStatusLabel(status) {
  return (
    STATUS_OPTIONS.find((item) => item.value === status)?.label ||
    status ||
    "Unknown"
  );
}

export default function AdminOrders() {
  const { user, logout } = useAuth();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);

  const [form, setForm] = useState(EMPTY_EDIT_FORM);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [toast, setToast] = useState(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const username = user?.username || "Administrator";
  const initial = username.charAt(0).toUpperCase();

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return undefined;

    const timer = window.setTimeout(() => {
      setToast(null);
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadOrders = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await api.get("admin/orders/");
      setOrders(getList(response.data));
    } catch (err) {
      console.error("Unable to load orders:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      const matchesSearch =
        !query ||
        [
          order.order_number,
          order.full_name,
          order.email,
          order.phone,
          order.city,
          order.pincode,
        ].some((value) =>
          String(value || "").toLowerCase().includes(query)
        );

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter((order) => order.status === "pending").length,
      processing: orders.filter((order) =>
        ["confirmed", "processing"].includes(order.status)
      ).length,
      shipped: orders.filter((order) =>
        ["shipped", "out_for_delivery"].includes(order.status)
      ).length,
      delivered: orders.filter((order) => order.status === "delivered").length,
      revenue: orders
        .filter((order) => order.status !== "cancelled")
        .reduce(
          (total, order) => total + Number(order.total_amount || 0),
          0
        ),
    };
  }, [orders]);

  const openDetails = (order) => {
    setSelectedOrder(order);
  };

  const closeDetails = () => {
    setSelectedOrder(null);
  };

  const openEdit = (order) => {
    setEditingOrder(order);
    setModalError("");

    setForm({
      status: order.status || "pending",
      payment_status: order.payment_status || "pending",
      tracking_number: order.tracking_number || "",
      estimated_delivery_date: getDateInputValue(
        order.estimated_delivery_date
      ),
    });
  };

  const closeEdit = () => {
    if (saving) return;

    setEditingOrder(null);
    setForm(EMPTY_EDIT_FORM);
    setModalError("");
  };

  const updateForm = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const saveOrder = async (event) => {
    event.preventDefault();

    if (!editingOrder || saving) return;

    if (editingOrder.status === "cancelled") {
      setModalError("Cancelled orders cannot be edited.");
      return;
    }

    try {
      setSaving(true);
      setModalError("");

      const payload = {
        status: form.status,
        payment_status: form.payment_status,
        tracking_number: form.tracking_number.trim(),
        estimated_delivery_date:
          form.estimated_delivery_date || null,
      };

      const response = await api.patch(
        `admin/orders/${editingOrder.id}/`,
        payload
      );

      const updatedOrder = response.data;

      setOrders((current) =>
        current.map((order) =>
          order.id === editingOrder.id
            ? { ...order, ...updatedOrder }
            : order
        )
      );

      setSelectedOrder((current) =>
        current?.id === editingOrder.id
          ? { ...current, ...updatedOrder }
          : current
      );

      setEditingOrder(null);
      setForm(EMPTY_EDIT_FORM);

      showToast("Order updated successfully.");
    } catch (err) {
      console.error("Unable to update order:", err);
      setModalError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const getFullAddress = (order) =>
    [
      order.address,
      order.landmark,
      order.city,
      order.state,
      order.pincode,
    ]
      .filter(Boolean)
      .join(", ");

  /* UI-only: Escape key and page scroll lock */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (signOutOpen) setSignOutOpen(false);
      else if (editingOrder) closeEdit();
      else if (selectedOrder) closeDetails();
      else setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const lock = menuOpen || signOutOpen || selectedOrder || editingOrder;
    document.body.style.overflow = lock ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen, signOutOpen, selectedOrder, editingOrder]);

  const filterChips = [
    { value: "all", label: "All", count: orders.length },
    ...STATUS_OPTIONS.map((o) => ({
      ...o,
      count: orders.filter((order) => order.status === o.value).length,
    })),
  ];

  const statCards = [
    { label: "Total orders", value: stats.total, icon: ShoppingBag },
    { label: "Pending", value: stats.pending, icon: Clock },
    { label: "Processing", value: stats.processing, icon: Package },
    { label: "In transit", value: stats.shipped, icon: Truck },
    { label: "Delivered", value: stats.delivered, icon: CheckCircle2 },
  ];

  return (
    <div className="ao-layout">
      {/* MOBILE TOP BAR */}
      <header className="ao-mobilebar">
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu">
          <Menu size={22} />
        </button>
        <Link to="/" className="ao-brand">ÉLAN<em>.</em></Link>
        <span className="ao-avatar" aria-hidden="true">{initial}</span>
      </header>

      {menuOpen && <div className="ao-scrim" onClick={() => setMenuOpen(false)} />}

      {/* SIDEBAR */}
      <aside className={`ao-sidebar ${menuOpen ? "is-open" : ""}`} aria-label="Admin navigation">
        <div className="ao-sidebar__head">
          <Link to="/" className="ao-brand">ÉLAN<em>.</em></Link>
          <button type="button" className="ao-sidebar__close" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <span className="ao-sidebar__label">Management</span>

        <nav className="ao-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={item.path === "/admin/orders" ? "is-active" : ""}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={18} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="ao-sidebar__foot">
          <Link to="/" className="ao-store-link">View store <ExternalLink size={14} /></Link>
          <button type="button" className="ao-logout" onClick={() => setSignOutOpen(true)}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="ao-main">
        <header className="ao-topbar">
          <div>
            <span className="ao-label">ÉLAN / Administration</span>
            <h1>Order management</h1>
          </div>

          <div className="ao-user">
            <span>
              <small>Signed in as</small>
              <strong>{username}</strong>
            </span>
            <span className="ao-avatar">{initial}</span>
          </div>
        </header>

        <section className="ao-intro">
          <div>
            <span className="ao-label">Store operations</span>
            <h2>Customer orders</h2>
            <p>
              Review purchases, manage fulfilment, and keep customers
              informed about their deliveries.
            </p>
          </div>

          <button
            type="button"
            className="ao-btn ao-btn--dark"
            onClick={() => loadOrders(true)}
            disabled={refreshing}
          >
            <RefreshCw size={16} className={refreshing ? "ao-spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh orders"}
          </button>
        </section>

        <section className="ao-stats">
          {statCards.map(({ label, value, icon: Icon }) => (
            <article className="ao-stat" key={label}>
              <span className="ao-stat__icon"><Icon size={19} /></span>
              <div>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            </article>
          ))}
        </section>

        <section className="ao-revenue">
          <div>
            <span>Order value · non-cancelled orders</span>
            <strong>{formatPrice(stats.revenue)}</strong>
          </div>
          <IndianRupee size={26} />
        </section>

        <section className="ao-panel">
          <div className="ao-panel__head">
            <div>
              <span className="ao-label">Order register</span>
              <h2>All orders</h2>
            </div>
            <span className="ao-count">
              {filteredOrders.length} {filteredOrders.length === 1 ? "order" : "orders"}
            </span>
          </div>

          <div className="ao-toolbar">
            <label className="ao-search">
              <Search size={17} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search order, customer, phone..."
                aria-label="Search orders"
              />
            </label>

            <div className="ao-chips" role="group" aria-label="Filter orders by status">
              {filterChips.map((chip) => (
                <button
                  type="button"
                  key={chip.value}
                  className={statusFilter === chip.value ? "is-active" : ""}
                  aria-pressed={statusFilter === chip.value}
                  onClick={() => setStatusFilter(chip.value)}
                >
                  {chip.label} <span>{chip.count}</span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="ao-banner" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
              <button type="button" onClick={() => loadOrders()}>Try again</button>
            </div>
          )}

          {loading ? (
            <div className="ao-state">
              <span className="ao-loader" />
              <p>Loading customer orders...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="ao-state">
              <ShoppingBag size={34} />
              <h3>No orders found</h3>
              <p>
                {search || statusFilter !== "all"
                  ? "Try changing your search or status filter."
                  : "Customer orders will appear here when they are placed."}
              </p>
            </div>
          ) : (
            <div className="ao-table-wrap">
              <table className="ao-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td data-label="Order">
                        <strong className="ao-order-no">
                          {order.order_number || `ORDER-${order.id}`}
                        </strong>
                        <span className="ao-sub">
                          {(order.items || []).length} product line(s)
                        </span>
                      </td>

                      <td data-label="Customer">
                        <strong>{order.full_name || "Customer"}</strong>
                        <span className="ao-sub">{order.phone}</span>
                      </td>

                      <td data-label="Date">{formatDate(order.created_at)}</td>

                      <td data-label="Amount" className="ao-amount">
                        {formatPrice(order.total_amount)}
                      </td>

                      <td data-label="Payment">
                        <span className={`ao-pay ${order.payment_status || "pending"}`}>
                          {order.payment_status || "pending"}
                        </span>
                        <span className="ao-sub">
                          {(order.payment_method || "COD").toUpperCase()}
                        </span>
                      </td>

                      <td data-label="Status">
                        <span className={`ao-status ${order.status || "pending"}`}>
                          <i />
                          {getStatusLabel(order.status)}
                        </span>
                      </td>

                      <td data-label="Actions">
                        <div className="ao-actions">
                          <button
                            type="button"
                            title="View order"
                            aria-label={`View ${order.order_number}`}
                            onClick={() => openDetails(order)}
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            type="button"
                            title="Edit order"
                            aria-label={`Edit ${order.order_number}`}
                            onClick={() => openEdit(order)}
                            disabled={order.status === "cancelled"}
                          >
                            <Pencil size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* ORDER DETAILS DIALOG */}
      {selectedOrder && (
        <div
          className="ao-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDetails();
          }}
        >
          <section
            className="ao-dialog ao-dialog--wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ao-details-title"
          >
            <div className="ao-dialog__head ao-dialog__head--dark">
              <div>
                <span className="ao-label ao-label--gold">Order information</span>
                <h2 id="ao-details-title">Order details</h2>
                <p>{selectedOrder.order_number}</p>
              </div>

              <button type="button" className="ao-close" onClick={closeDetails} aria-label="Close order details">
                <X size={20} />
              </button>
            </div>

            <div className="ao-dialog__body">
              <div className="ao-topline">
                <span className={`ao-status ${selectedOrder.status || "pending"}`}>
                  <i />
                  {getStatusLabel(selectedOrder.status)}
                </span>
                <span className="ao-sub">Placed {formatDateTime(selectedOrder.created_at)}</span>
              </div>

              <div className="ao-two">
                <div className="ao-block">
                  <h3><Users size={16} /> Customer</h3>
                  <strong>{selectedOrder.full_name}</strong>
                  {selectedOrder.phone && (
                    <p><Phone size={14} /> {selectedOrder.phone}</p>
                  )}
                  {selectedOrder.email && (
                    <p><Mail size={14} /> {selectedOrder.email}</p>
                  )}
                </div>

                <div className="ao-block">
                  <h3><MapPin size={16} /> Delivery address</h3>
                  <p>{getFullAddress(selectedOrder) || "Address unavailable"}</p>
                </div>
              </div>

              <div className="ao-section">
                <h3>Products ordered</h3>

                {(selectedOrder.items || []).length ? (
                  <div className="ao-products">
                    {selectedOrder.items.map((item) => (
                      <div className="ao-product" key={item.id}>
                        <div>
                          <strong>{item.product_name}</strong>
                          <span>
                            SKU: {item.product_sku || "N/A"}
                            {item.selected_size ? ` · Size ${item.selected_size}` : ""}
                            {item.selected_color ? ` · ${item.selected_color}` : ""}
                          </span>
                          <small>
                            Qty: {item.quantity} × {formatPrice(item.unit_price)}
                          </small>
                        </div>
                        <strong>{formatPrice(item.total_price)}</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="ao-sub">No product details available.</p>
                )}
              </div>

              <div className="ao-section">
                <h3>Payment summary</h3>

                <div className="ao-line">
                  <span>Subtotal</span>
                  <strong>{formatPrice(selectedOrder.subtotal)}</strong>
                </div>

                <div className="ao-line">
                  <span>Shipping</span>
                  <strong>
                    {Number(selectedOrder.shipping_charge || 0) === 0
                      ? "FREE"
                      : formatPrice(selectedOrder.shipping_charge)}
                  </strong>
                </div>

                <div className="ao-line is-total">
                  <span>Total</span>
                  <strong>{formatPrice(selectedOrder.total_amount)}</strong>
                </div>

                <div className="ao-line">
                  <span>Payment method</span>
                  <strong>{(selectedOrder.payment_method || "COD").toUpperCase()}</strong>
                </div>

                <div className="ao-line">
                  <span>Payment status</span>
                  <strong>{(selectedOrder.payment_status || "pending").toUpperCase()}</strong>
                </div>
              </div>

              <div className="ao-section ao-section--tint">
                <h3><Truck size={16} /> Delivery tracking</h3>

                <div className="ao-line">
                  <span>Tracking number</span>
                  <strong>{selectedOrder.tracking_number || "Not assigned"}</strong>
                </div>

                <div className="ao-line">
                  <span>Estimated delivery</span>
                  <strong>{formatDate(selectedOrder.estimated_delivery_date)}</strong>
                </div>
              </div>

              {selectedOrder.customer_note && (
                <div className="ao-section">
                  <h3>Customer note</h3>
                  <p className="ao-note">{selectedOrder.customer_note}</p>
                </div>
              )}
            </div>

            <div className="ao-dialog__foot">
              <button type="button" className="ao-btn ao-btn--ghost" onClick={closeDetails}>
                Close
              </button>

              {selectedOrder.status !== "cancelled" && (
                <button
                  type="button"
                  className="ao-btn ao-btn--gold"
                  onClick={() => {
                    const order = selectedOrder;
                    closeDetails();
                    openEdit(order);
                  }}
                >
                  <Pencil size={16} />
                  Update order
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* UPDATE ORDER DIALOG */}
      {editingOrder && (
        <div
          className="ao-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              closeEdit();
            }
          }}
        >
          <section
            className="ao-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ao-edit-title"
          >
            <div className="ao-dialog__head">
              <div>
                <span className="ao-label">Fulfilment control</span>
                <h2 id="ao-edit-title">Update order</h2>
                <p>{editingOrder.order_number}</p>
              </div>

              <button type="button" className="ao-close ao-close--light" onClick={closeEdit} disabled={saving} aria-label="Close update form">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveOrder}>
              <div className="ao-dialog__body ao-form">
                <label className="ao-field">
                  <span>Order status</span>
                  <select
                    value={form.status}
                    onChange={(event) => updateForm("status", event.target.value)}
                    required
                  >
                    {STATUS_OPTIONS.filter((option) => option.value !== "cancelled").map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ao-field">
                  <span>Payment status</span>
                  <select
                    value={form.payment_status}
                    onChange={(event) => updateForm("payment_status", event.target.value)}
                    required
                  >
                    {PAYMENT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ao-field">
                  <span>Tracking number</span>
                  <input
                    type="text"
                    value={form.tracking_number}
                    onChange={(event) => updateForm("tracking_number", event.target.value)}
                    placeholder="Enter courier tracking number"
                    maxLength={100}
                  />
                </label>

                <label className="ao-field">
                  <span>Estimated delivery date</span>
                  <span className="ao-dateinput">
                    <CalendarDays size={17} />
                    <input
                      type="date"
                      value={form.estimated_delivery_date}
                      onChange={(event) => updateForm("estimated_delivery_date", event.target.value)}
                    />
                  </span>
                </label>

                {modalError && (
                  <div className="ao-inline-error" role="alert">
                    <AlertCircle size={17} />
                    <p>{modalError}</p>
                  </div>
                )}
              </div>

              <div className="ao-dialog__foot">
                <button type="button" className="ao-btn ao-btn--ghost" onClick={closeEdit} disabled={saving}>
                  Cancel
                </button>

                <button type="submit" className="ao-btn ao-btn--gold" disabled={saving}>
                  {saving ? (
                    <>
                      <RefreshCw size={16} className="ao-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      Save changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* SIGN OUT CONFIRMATION */}
      {signOutOpen && (
        <div
          className="ao-overlay ao-overlay--center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSignOutOpen(false);
          }}
        >
          <section className="ao-confirm" role="alertdialog" aria-modal="true" aria-labelledby="ao-signout-title">
            <span className="ao-confirm__icon"><LogOut size={24} /></span>
            <span className="ao-label">Account</span>
            <h2 id="ao-signout-title">Sign out of administration?</h2>
            <p>You will need to sign in again to manage your store.</p>
            <div className="ao-confirm__actions">
              <button type="button" className="ao-btn ao-btn--ghost" onClick={() => setSignOutOpen(false)} autoFocus>
                Stay signed in
              </button>
              <button type="button" className="ao-btn ao-btn--gold" onClick={logout}>
                Yes, sign out
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className={`ao-toast ${toast.type}`} role={toast.type === "error" ? "alert" : "status"}>
          <span className="ao-toast__icon">
            {toast.type === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          </span>
          <div>
            <strong>{toast.type === "error" ? "Something needs attention" : "Done"}</strong>
            <p>{toast.message}</p>
          </div>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
