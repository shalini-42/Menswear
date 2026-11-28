import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Users,
  UserCheck,
  UserX,
  Search,
  RefreshCw,
  Eye,
  ShieldCheck,
  Mail,
  Phone,
  CalendarDays,
  X,
  Check,
  Ban,
  UserRound,
  AlertTriangle,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import "./AdminCustomers.css";

function getErrorMessage(error) {
  const data = error.response?.data;

  if (!data) {
    return error.message || "Something went wrong. Check your connection.";
  }

  if (typeof data === "string") return data;
  if (data.detail) return data.detail;

  return Object.entries(data)
    .map(([field, messages]) =>
      `${field}: ${
        Array.isArray(messages) ? messages.join(", ") : messages
      }`
    )
    .join(" | ");
}

function getList(data) {
  return Array.isArray(data) ? data : data?.results || [];
}

function formatDate(value) {
  if (!value) return "Never";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getCustomerName(customer) {
  return (
    customer.full_name ||
    [customer.first_name, customer.last_name].filter(Boolean).join(" ") ||
    customer.username ||
    "Customer"
  );
}

/* ---------- presentational helpers (no logic) ---------- */

function Status({ active, long }) {
  return (
    <span className={`cu-status ${active ? "is-on" : "is-off"}`}>
      <i />
      {active ? (long ? "Active account" : "Active") : long ? "Inactive account" : "Inactive"}
    </span>
  );
}

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD CUSTOMERS
  const loadCustomers = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("auth/admin/customers/");
      setCustomers(getList(response.data));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  // FILTER CUSTOMERS
  const filteredCustomers = useMemo(() => {
    const value = search.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesSearch =
        !value ||
        [
          customer.username,
          customer.full_name,
          customer.first_name,
          customer.last_name,
          customer.email,
          customer.phone,
        ].some((item) => item?.toLowerCase().includes(value));

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && customer.is_active) ||
        (statusFilter === "inactive" && !customer.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [customers, search, statusFilter]);

  const activeCount = customers.filter(
    (customer) => customer.is_active
  ).length;

  const inactiveCount = customers.length - activeCount;

  // VIEW CUSTOMER DETAILS
  const openCustomerDetails = async (customer) => {
    setSelectedCustomer(customer);

    try {
      const response = await api.get(
        `auth/admin/customers/${customer.id}/`
      );

      setSelectedCustomer(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // OPEN STATUS CONFIRMATION
  const openStatusDialog = (customer) => {
    setStatusTarget(customer);
  };

  // ACTIVATE OR DEACTIVATE CUSTOMER
  const handleStatusChange = async () => {
    if (!statusTarget || saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const customerId = statusTarget.id;
    const nextStatus = !statusTarget.is_active;

    try {
      const response = await api.patch(
        `auth/admin/customers/${customerId}/`,
        {
          is_active: nextStatus,
        }
      );

      const updatedCustomer = response.data;

      setCustomers((previous) =>
        previous.map((customer) =>
          customer.id === customerId
            ? { ...customer, ...updatedCustomer }
            : customer
        )
      );

      setSelectedCustomer((previous) =>
        previous?.id === customerId
          ? { ...previous, ...updatedCustomer }
          : previous
      );

      setStatusTarget(null);

      setSuccess(
        nextStatus
          ? "Customer account activated successfully."
          : "Customer account deactivated successfully."
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const closeDetails = () => {
    setSelectedCustomer(null);
  };

  /* UI-only: toast auto-dismiss, Escape key, page scroll lock */
  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(""), 4500);
    return () => clearTimeout(t);
  }, [success]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(""), 7000);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (statusTarget) {
        if (!saving) setStatusTarget(null);
      } else if (selectedCustomer) {
        setSelectedCustomer(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    document.body.style.overflow = selectedCustomer || statusTarget ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [selectedCustomer, statusTarget]);

  const filters = [
    { id: "all", label: "All", count: customers.length },
    { id: "active", label: "Active", count: activeCount },
    { id: "inactive", label: "Inactive", count: inactiveCount },
  ];

  return (
    <div className="cu-page">
      {/* TOASTS */}
      <div className="cu-toasts" aria-live="polite">
        {success && (
          <div className="cu-toast is-success" role="status">
            <span className="cu-toast__icon"><Check size={16} /></span>
            <div>
              <strong>Done</strong>
              <p>{success}</p>
            </div>
            <button type="button" onClick={() => setSuccess("")} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}
        {error && (
          <div className="cu-toast is-error" role="alert">
            <span className="cu-toast__icon"><AlertTriangle size={16} /></span>
            <div>
              <strong>Something needs attention</strong>
              <p>{error}</p>
            </div>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}
      </div>

      {/* TOP NAVIGATION */}
      <header className="cu-topbar">
        <Link to="/admin/dashboard" className="cu-back">
          <ArrowLeft size={17} />
          <span>Dashboard</span>
        </Link>

        <div className="cu-brand">
          ÉLAN<em>.</em>
          <small>Administration</small>
        </div>
      </header>

      <main className="cu-content">
        {/* PAGE HEADING */}
        <section className="cu-heading">
          <div>
            <span className="cu-label">Customer relationships</span>
            <h1>Customers</h1>
            <p>View registered customers and manage their account access.</p>
          </div>

          <button
            type="button"
            className="cu-btn cu-btn--dark"
            onClick={loadCustomers}
            disabled={loading}
          >
            <RefreshCw size={17} className={loading ? "cu-spin" : ""} />
            Refresh
          </button>
        </section>

        {/* STATISTICS */}
        <section className="cu-stats">
          <article className="cu-stat">
            <span className="cu-stat__icon"><Users size={20} /></span>
            <div>
              <span>Total customers</span>
              <strong>{customers.length}</strong>
              <small>Registered accounts</small>
            </div>
          </article>

          <article className="cu-stat">
            <span className="cu-stat__icon"><UserCheck size={20} /></span>
            <div>
              <span>Active customers</span>
              <strong>{activeCount}</strong>
              <small>Accounts with access</small>
            </div>
          </article>

          <article className="cu-stat cu-stat--dark">
            <span className="cu-stat__icon"><UserX size={20} /></span>
            <div>
              <span>Inactive customers</span>
              <strong>{inactiveCount}</strong>
              <small>Accounts restricted</small>
            </div>
          </article>
        </section>

        {/* CUSTOMER TABLE */}
        <section className="cu-panel">
          <div className="cu-toolbar">
            <div className="cu-toolbar__title">
              <h2>All customers</h2>
              <p>{filteredCustomers.length} of {customers.length} customers</p>
            </div>

            <div className="cu-toolbar__controls">
              <label className="cu-search">
                <Search size={16} />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email or phone..."
                  aria-label="Search customers"
                />
              </label>

              <div className="cu-filter" role="group" aria-label="Filter customers by status">
                {filters.map((f) => (
                  <button
                    type="button"
                    key={f.id}
                    className={statusFilter === f.id ? "is-active" : ""}
                    aria-pressed={statusFilter === f.id}
                    onClick={() => setStatusFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="cu-state">
              <RefreshCw size={26} className="cu-spin" />
              <span>Loading customers...</span>
            </div>
          ) : (
            <div className="cu-table-wrap">
              <table className="cu-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Email address</th>
                    <th>Phone</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCustomers.length === 0 ? (
                    <tr className="cu-empty-row">
                      <td colSpan="6">
                        <div className="cu-empty">
                          <Users size={30} />
                          <strong>No customers found</strong>
                          <span>Try changing your search or account filter.</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((customer) => (
                      <tr key={customer.id}>
                        <td data-label="Customer">
                          <div className="cu-person">
                            <div className="cu-avatar">
                              {getCustomerName(customer).charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <strong>{getCustomerName(customer)}</strong>
                              <small>@{customer.username}</small>
                            </div>
                          </div>
                        </td>

                        <td data-label="Email" className="cu-break">{customer.email || "—"}</td>
                        <td data-label="Phone">{customer.phone || "—"}</td>
                        <td data-label="Joined">{formatDate(customer.date_joined)}</td>

                        <td data-label="Status">
                          <Status active={customer.is_active} />
                        </td>

                        <td data-label="Actions">
                          <div className="cu-actions">
                            <button
                              type="button"
                              onClick={() => openCustomerDetails(customer)}
                              title="View customer"
                              aria-label={`View ${getCustomerName(customer)}`}
                            >
                              <Eye size={16} />
                            </button>

                            <button
                              type="button"
                              className={customer.is_active ? "is-danger" : "is-positive"}
                              onClick={() => openStatusDialog(customer)}
                              title={customer.is_active ? "Deactivate account" : "Activate account"}
                              aria-label={`${customer.is_active ? "Deactivate" : "Activate"} ${getCustomerName(customer)}`}
                            >
                              {customer.is_active ? <Ban size={16} /> : <Check size={16} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* CUSTOMER DETAILS DIALOG */}
      {selectedCustomer && (
        <div
          className="cu-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDetails();
          }}
        >
          <section
            className="cu-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-details-title"
          >
            <div className="cu-profile">
              <button type="button" className="cu-close" onClick={closeDetails} aria-label="Close">
                <X size={20} />
              </button>

              <div className="cu-profile__avatar">
                {getCustomerName(selectedCustomer).charAt(0).toUpperCase()}
              </div>

              <span className="cu-label cu-label--gold">Customer profile</span>
              <h2 id="customer-details-title">{getCustomerName(selectedCustomer)}</h2>
              <p>@{selectedCustomer.username}</p>
              <Status active={selectedCustomer.is_active} long />
            </div>

            <div className="cu-details">
              <div>
                <Mail size={18} />
                <span>
                  <small>Email address</small>
                  <strong>{selectedCustomer.email || "Not provided"}</strong>
                </span>
              </div>

              <div>
                <Phone size={18} />
                <span>
                  <small>Phone number</small>
                  <strong>{selectedCustomer.phone || "Not provided"}</strong>
                </span>
              </div>

              <div>
                <UserRound size={18} />
                <span>
                  <small>Username</small>
                  <strong>{selectedCustomer.username}</strong>
                </span>
              </div>

              <div>
                <CalendarDays size={18} />
                <span>
                  <small>Registration date</small>
                  <strong>{formatDate(selectedCustomer.date_joined)}</strong>
                </span>
              </div>

              <div>
                <ShieldCheck size={18} />
                <span>
                  <small>Last login</small>
                  <strong>{formatDate(selectedCustomer.last_login)}</strong>
                </span>
              </div>
            </div>

            <div className="cu-dialog__foot">
              <button type="button" className="cu-btn cu-btn--ghost" onClick={closeDetails}>
                Close
              </button>

              <button
                type="button"
                className={`cu-btn ${selectedCustomer.is_active ? "cu-btn--danger" : "cu-btn--gold"}`}
                onClick={() => {
                  openStatusDialog(selectedCustomer);
                  closeDetails();
                }}
              >
                {selectedCustomer.is_active ? "Deactivate account" : "Activate account"}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ACTIVATE / DEACTIVATE CONFIRMATION */}
      {statusTarget && (
        <div
          className="cu-overlay cu-overlay--center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setStatusTarget(null);
          }}
        >
          <section
            className={`cu-confirm ${statusTarget.is_active ? "is-warning" : "is-positive"}`}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cu-confirm-title"
          >
            <span className="cu-confirm__icon">
              {statusTarget.is_active ? <Ban size={24} /> : <UserCheck size={24} />}
            </span>

            <span className="cu-label">Account management</span>

            <h2 id="cu-confirm-title">
              {statusTarget.is_active ? "Deactivate customer?" : "Activate customer?"}
            </h2>

            <p>
              {statusTarget.is_active
                ? `Are you sure you want to deactivate ${getCustomerName(
                    statusTarget
                  )}'s account? They will no longer be able to log in.`
                : `Would you like to restore account access for ${getCustomerName(
                    statusTarget
                  )}?`}
            </p>

            <div className="cu-confirm__actions">
              <button
                type="button"
                className="cu-btn cu-btn--ghost"
                onClick={() => setStatusTarget(null)}
                disabled={saving}
                autoFocus
              >
                Cancel
              </button>

              <button
                type="button"
                className={`cu-btn ${statusTarget.is_active ? "cu-btn--danger" : "cu-btn--gold"}`}
                onClick={handleStatusChange}
                disabled={saving}
              >
                {saving
                  ? "Please wait..."
                  : statusTarget.is_active
                    ? "Yes, deactivate"
                    : "Yes, activate"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
