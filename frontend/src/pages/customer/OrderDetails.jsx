import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  MapPin,
  Phone,
  Mail,
  Truck,
  CreditCard,
  CalendarDays,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Copy,
  ShoppingBag,
  Sparkles,
  Shirt,
  ShieldCheck,
  ShieldAlert,
  Check,
  X,
} from "lucide-react";

import api from "../../services/api";
import "./OrderDetails.css";

const STATUS_STEPS = [
  { key: "pending", label: "Order Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Tailoring & Processing" },
  { key: "shipped", label: "Shipped via Courier" },
  { key: "out_for_delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered to Wardrobe" },
];

const STATUS_LABELS = {
  pending: "Pending Atelier Review",
  confirmed: "Confirmed by Atelier",
  processing: "Tailoring in Progress",
  shipped: "Dispatched & In Transit",
  out_for_delivery: "Out for Delivery Today",
  delivered: "Delivered Successfully",
  cancelled: "Reservation Cancelled",
};

const formatPrice = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getStatusLabel = (status) =>
  STATUS_LABELS[String(status || "").toLowerCase()] ||
  String(status || "Pending").replaceAll("_", " ");

const getOrderItems = (order) =>
  order?.items || order?.order_items || order?.orderItems || [];

const getProductName = (item) =>
  item.product_name || item.name || item.product?.name || "Boys Tailored Shirt";

const getProductImage = (item) =>
  item.product_image ||
  item.image ||
  item.product?.primary_image ||
  item.product?.image ||
  item.product?.images?.[0]?.image ||
  "";

const getProductSku = (item) =>
  item.product_sku || item.sku || item.product?.sku || "";

const getItemPrice = (item) =>
  Number(item.unit_price ?? item.price ?? item.product_price ?? 0);

const getItemTotal = (item) =>
  Number(item.total_price ?? item.line_total ?? item.total ?? 0);

const getOrderTotal = (order) =>
  Number(order?.total_amount ?? order?.total ?? 0);

const getFullAddress = (order) =>
  [
    order?.address,
    order?.landmark,
    order?.city,
    order?.state,
    order?.pincode,
  ]
    .filter(Boolean)
    .join(", ");

export default function OrderDetails() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelModal, setCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState(null);
  const [copied, setCopied] = useState(false);

  // Prevent background scroll while cancel dialog is open
  useEffect(() => {
    document.body.style.overflow = cancelModal ? "hidden" : "unset";

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !cancelling) {
        setCancelModal(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [cancelModal, cancelling]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3500);
  };

  const fetchOrder = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(`orders/${id}/`);
      setOrder(response.data);
    } catch (err) {
      console.error("Order details error:", err);
      setError(
        err.response?.data?.detail ||
          err.response?.data?.error ||
          "Unable to load this bespoke order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleCancelOrder = async () => {
    try {
      setCancelling(true);

      await api.post(`orders/${id}/cancel/`);

      setCancelModal(false);
      showToast("Your reservation has been cancelled successfully.");
      await fetchOrder();
    } catch (err) {
      console.error("Cancel order error:", err);
      showToast(
        err.response?.data?.detail ||
          err.response?.data?.error ||
          "Unable to cancel this order.",
        "error"
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleCopyTracking = async () => {
    if (!order?.tracking_number) return;

    try {
      await navigator.clipboard.writeText(order.tracking_number);
      setCopied(true);
      showToast("Tracking number copied to clipboard.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Unable to copy tracking number.", "error");
    }
  };

  if (loading) {
    return (
      <main className="dtl-luxe-page">
        <div className="dtl-container">
          <div className="dtl-loading-box">
            <div className="dtl-gold-spinner" />
            <p>Accessing your Atelier order dossier...</p>
          </div>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="dtl-luxe-page">
        <div className="dtl-container">
          <div className="dtl-error-card">
            <div className="dtl-error-crest">
              <AlertCircle size={34} />
            </div>
            <h2>Order Not Found</h2>
            <p>{error || "We could not locate this order in our atelier archive."}</p>
            <Link to="/my-orders" className="btn-dtl-back">
              <ArrowLeft size={16} />
              <span>Back to My Orders</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const items = getOrderItems(order);
  const status = String(order.status || "pending").toLowerCase();
  const isCancelled = status === "cancelled";
  const isDelivered = status === "delivered";

  const currentStep = STATUS_STEPS.findIndex((step) => step.key === status);
  const canCancel = ["pending", "confirmed"].includes(status);

  const subtotal = Number(order.subtotal || 0);
  const shipping = Number(order.shipping_charge || 0);
  const total = getOrderTotal(order);

  return (
    <main className="dtl-luxe-page">
      <div className="dtl-container">
        {/* Top Breadcrumb Bar */}
        <div className="dtl-topbar">
          <Link to="/my-orders" className="dtl-back-link">
            <ArrowLeft size={16} />
            <span>RETURN TO ORDER ARCHIVE</span>
          </Link>

          <div className="dtl-brand-badge">
            <Shirt size={14} className="gold-icon" />
            <span>ÉLAN BOYS SHIRT ATELIER</span>
          </div>
        </div>

        {/* Hero Header Card */}
        <section className="dtl-header-card">
          <div className="dtl-header-main">
            <div className="dtl-status-crest">
              {isCancelled ? (
                <XCircle size={30} className="crest-cancelled" />
              ) : isDelivered ? (
                <CheckCircle2 size={30} className="crest-delivered" />
              ) : (
                <Package size={30} className="crest-active" />
              )}
            </div>

            <div className="dtl-header-copy">
              <div className="dtl-gold-chip">
                <Sparkles size={12} />
                <span>CONFIRMED RESERVATION</span>
              </div>

              <h1>Order #{order.order_number || order.id}</h1>
              <p className="dtl-order-timestamp">
                Placed with atelier on <strong>{formatDateTime(order.created_at)}</strong>
              </p>
            </div>
          </div>

          <div className="dtl-header-badge-box">
            <span className={`dtl-status-pill status-${status}`}>
              <span className="dot" />
              <span>{getStatusLabel(status)}</span>
            </span>
            <span className="status-subcaption">Real-Time Production Status</span>
          </div>
        </section>

        {/* Estimated Delivery Banner */}
        {order.estimated_delivery_date && !isCancelled && (
          <section className="dtl-delivery-banner">
            <div className="delivery-icon-box">
              <CalendarDays size={24} />
            </div>
            <div>
              <span className="banner-kicker">ESTIMATED WARDROBE ARRIVAL</span>
              <h3>{formatDate(order.estimated_delivery_date)}</h3>
            </div>
          </section>
        )}

        {/* 6-Step Visual Tracking Stepper */}
        {!isCancelled && (
          <section className="dtl-timeline-section">
            <div className="timeline-header">
              <div>
                <span className="timeline-kicker">ATELIER DISPATCH PIPELINE</span>
                <h2>Order Tracking Journey</h2>
              </div>
              <Truck size={22} className="timeline-truck" />
            </div>

            <div className="dtl-stepper-track">
              {STATUS_STEPS.map((step, index) => {
                const completed = currentStep >= 0 && index <= currentStep;
                const active = index === currentStep;

                return (
                  <div
                    className={`stepper-node ${completed ? "completed" : ""} ${
                      active ? "active" : ""
                    }`}
                    key={step.key}
                  >
                    <div className="stepper-circle">
                      {completed ? (
                        <Check size={16} strokeWidth={3} />
                      ) : (
                        <span>{index + 1}</span>
                      )}
                    </div>
                    <span className="stepper-label">{step.label}</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Cancelled Notice */}
        {isCancelled && (
          <section className="dtl-cancelled-alert">
            <XCircle size={26} className="alert-icon" />
            <div>
              <h3>Reservation Voided & Cancelled</h3>
              <p>
                This tailored shirt order is no longer scheduled for production or courier dispatch. If you have inquiries, our concierge is available.
              </p>
            </div>
          </section>
        )}

        {/* Courier Tracking Bar */}
        {order.tracking_number && !isCancelled && (
          <section className="dtl-courier-card">
            <div className="courier-left">
              <div className="courier-icon-box">
                <Truck size={22} />
              </div>
              <div>
                <span className="courier-kicker">COURIER TRACKING NUMBER</span>
                <h3>{order.tracking_number}</h3>
              </div>
            </div>

            <button
              type="button"
              className="btn-copy-tracking"
              onClick={handleCopyTracking}
              title="Copy tracking code"
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              <span>{copied ? "Copied" : "Copy Code"}</span>
            </button>
          </section>
        )}

        {/* Main Content Layout (Products + Sidebar) */}
        <div className="dtl-grid-layout">
          {/* Main Column */}
          <div className="dtl-main-col">
            {/* Products List Section */}
            <section className="dtl-card">
              <div className="dtl-card-header">
                <div>
                  <span className="card-kicker">TAILORED PIECES</span>
                  <h2>Shirts in This Order</h2>
                </div>
                <span className="items-count-badge">
                  {items.length} {items.length === 1 ? "SHIRT" : "SHIRTS"}
                </span>
              </div>

              {items.length > 0 ? (
                <div className="dtl-products-list">
                  {items.map((item, index) => {
                    const image = getProductImage(item);
                    const productName = getProductName(item);
                    const quantity = Number(item.quantity || 1);

                    return (
                      <article
                        className="dtl-product-card"
                        key={item.id || `${productName}-${index}`}
                      >
                        <div className="dtl-product-thumb">
                          {image ? (
                            <img
                              src={image}
                              alt={productName}
                              loading="lazy"
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                                event.currentTarget.parentElement?.classList.add("failed");
                              }}
                            />
                          ) : (
                            <Shirt size={28} className="fallback-shirt" />
                          )}
                        </div>

                        <div className="dtl-product-info">
                          <h3>{productName}</h3>

                          {getProductSku(item) && (
                            <span className="sku-tag">SKU: {getProductSku(item)}</span>
                          )}

                          <div className="attributes-cluster">
                            {item.selected_size && (
                              <span className="attr-chip">
                                Size: <strong>{item.selected_size}</strong>
                              </span>
                            )}
                            {item.selected_color && (
                              <span className="attr-chip">
                                Color: <strong>{item.selected_color}</strong>
                              </span>
                            )}
                            <span className="attr-chip">
                              Quantity: <strong>{quantity}</strong>
                            </span>
                          </div>
                        </div>

                        <div className="dtl-product-price-box">
                          <strong className="item-line-total">
                            {formatPrice(
                              getItemTotal(item) || getItemPrice(item) * quantity
                            )}
                          </strong>
                          <span className="item-unit-rate">
                            {formatPrice(getItemPrice(item))} / shirt
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="dtl-empty-items">
                  <Shirt size={30} />
                  <p>Product records are not attached to this dossier.</p>
                </div>
              )}
            </section>

            {/* Shipping Address */}
            <section className="dtl-card">
              <div className="dtl-card-header">
                <div>
                  <span className="card-kicker">DISPATCH DESTINATION</span>
                  <h2>Delivery Address</h2>
                </div>
                <MapPin size={20} className="gold-icon" />
              </div>

              <div className="dtl-address-body">
                <h3>{order.full_name}</h3>
                <p className="address-text">{getFullAddress(order) || "Address not provided"}</p>

                <div className="contact-details-row">
                  {order.phone && (
                    <div className="contact-pill">
                      <Phone size={14} />
                      <span>{order.phone}</span>
                    </div>
                  )}

                  {order.email && (
                    <div className="contact-pill">
                      <Mail size={14} />
                      <span>{order.email}</span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Special Instructions Note */}
            {order.customer_note && (
              <section className="dtl-card">
                <div className="dtl-card-header">
                  <div>
                    <span className="card-kicker">CUSTOM REQUEST</span>
                    <h2>Special Delivery Note</h2>
                  </div>
                  <Clock size={20} className="gold-icon" />
                </div>
                <div className="note-body">
                  <p>"{order.customer_note}"</p>
                </div>
              </section>
            )}
          </div>

          {/* Sidebar Column */}
          <aside className="dtl-sidebar-col">
            {/* Financial Summary */}
            <section className="dtl-card sidebar-card">
              <span className="card-kicker">FINANCIAL BREAKDOWN</span>
              <h2>Order Summary</h2>

              <div className="summary-row">
                <span>Subtotal ({items.length} items)</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>

              <div className="summary-row">
                <span>Tailoring & Delivery</span>
                <strong className={shipping === 0 ? "free-delivery-tag" : ""}>
                  {shipping === 0 ? "COMPLIMENTARY" : formatPrice(shipping)}
                </strong>
              </div>

              <div className="summary-gold-divider" />

              <div className="summary-grand-total">
                <div>
                  <span>FINAL TOTAL</span>
                  <small>Inclusive of taxes</small>
                </div>
                <strong>{formatPrice(total)}</strong>
              </div>

              <div className="payment-method-box">
                <CreditCard size={18} className="payment-icon" />
                <div>
                  <span className="method-label">PAYMENT METHOD</span>
                  <strong>{String(order.payment_method || "COD").toUpperCase()}</strong>
                </div>
              </div>

              <div className="payment-status-pill-box">
                <span className="status-title">Payment Settlement</span>
                <strong className="status-val">
                  {String(order.payment_status || "Pending").replaceAll("_", " ")}
                </strong>
              </div>
            </section>

            {/* Dossier Metadata */}
            <section className="dtl-card sidebar-card">
              <span className="card-kicker">DOSSIER AUDIT</span>
              <h2>Order Timeline</h2>

              <div className="info-meta-line">
                <span>Order Reference</span>
                <strong>#{order.order_number || order.id}</strong>
              </div>

              <div className="info-meta-line">
                <span>Reservation Placed</span>
                <strong>{formatDate(order.created_at)}</strong>
              </div>

              <div className="info-meta-line">
                <span>Last Updated</span>
                <strong>{formatDate(order.updated_at)}</strong>
              </div>

              <div className="info-meta-line">
                <span>Current Phase</span>
                <strong>{getStatusLabel(status)}</strong>
              </div>
            </section>

            {/* Action Buttons */}
            <div className="dtl-sidebar-actions">
              {canCancel && (
                <button
                  type="button"
                  className="btn-dtl-cancel"
                  onClick={() => setCancelModal(true)}
                >
                  <XCircle size={16} />
                  <span>Cancel Order</span>
                </button>
              )}

              <Link to="/shop" className="btn-dtl-shop">
                <ShoppingBag size={16} />
                <span>Explore More Shirts</span>
              </Link>

              <Link to="/my-orders" className="btn-dtl-all-orders">
                <ArrowLeft size={16} />
                <span>Return to All Orders</span>
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {/* ======================================================== */}
      {/* CANCEL RESERVATION DIALOG MESSAGE BOX MODAL              */}
      {/* ======================================================== */}
      {cancelModal && (
        <div
          className="dtl-dialog-backdrop"
          onClick={() => !cancelling && setCancelModal(false)}
        >
          <div
            className="dtl-dialog-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="dialog-close-btn"
              onClick={() => setCancelModal(false)}
              disabled={cancelling}
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>

            <div className="dialog-alert-crest">
              <ShieldAlert size={30} />
            </div>

            <span className="dialog-kicker">ATELIER CANCELLATION</span>
            <h3 id="cancel-title">Cancel This Order?</h3>

            <p className="dialog-copy">
              Are you sure you want to cancel order <strong>#{order.order_number || order.id}</strong>? Reserved tailored fabrics and shirt sizes will be returned to store inventory. This action cannot be undone.
            </p>

            <div className="dialog-buttons-row">
              <button
                type="button"
                className="btn-dialog-back"
                onClick={() => setCancelModal(false)}
                disabled={cancelling}
              >
                Keep Order
              </button>

              <button
                type="button"
                className="btn-dialog-confirm-cancel"
                onClick={handleCancelOrder}
                disabled={cancelling}
              >
                {cancelling ? "Revoking..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`dtl-floating-toast ${toast.type}`} role="status">
          {toast.type === "success" ? (
            <CheckCircle2 size={18} className="toast-icon success" />
          ) : (
            <AlertCircle size={18} className="toast-icon error" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </main>
  );
}
