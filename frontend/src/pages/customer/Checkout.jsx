import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserRound,
  Mail,
  Phone,
  Sparkles,
  Shirt,
  Lock,
  X,
  AlertCircle,
  FileText,
} from "lucide-react";

import api from "../../services/api";
import "./Checkout.css";

const formatPrice = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getCartItems = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

export default function Checkout() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  // Dialog State: Pre-submission Order Review Modal
  const [showReviewDialog, setShowReviewDialog] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    landmark: "",
    payment_method: "cod",
    customer_note: "",
  });

  // Lock body scroll when order review dialog is open
  useEffect(() => {
    document.body.style.overflow = showReviewDialog ? "hidden" : "unset";

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !placingOrder) {
        setShowReviewDialog(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showReviewDialog, placingOrder]);

  useEffect(() => {
    fetchCart();
    fetchSavedProfile();
  }, []);

  const fetchCart = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("cart/");
      setItems(getCartItems(response.data));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load your shopping bag. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchSavedProfile = async () => {
    try {
      const response = await api.get("auth/profile/");
      const data = response.data;

      const fullName =
        `${data.first_name || ""} ${data.last_name || ""}`.trim();

      setForm((previous) => ({
        ...previous,
        full_name: fullName || previous.full_name,
        phone: data.phone || previous.phone,
        email: data.email || previous.email,
        address: data.address || previous.address,
        city: data.city || previous.city,
        state: data.state || previous.state,
        pincode: data.pincode || previous.pincode,
        landmark: data.landmark || previous.landmark,
      }));
    } catch (err) {
      console.error("Saved profile loading failed:", err);
    } finally {
      setProfileLoaded(true);
    }
  };

  const subtotal = useMemo(() => {
    return items.reduce((total, item) => {
      const lineTotal =
        item.line_total ??
        Number(item.unit_price || 0) * Number(item.quantity || 0);

      return total + Number(lineTotal || 0);
    }, 0);
  }, [items]);

  const totalQuantity = useMemo(
    () =>
      items.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
      ),
    [items]
  );

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const getErrorMessage = (data) => {
    if (!data) return "Something went wrong. Please try again.";
    if (typeof data === "string") return data;
    if (data.detail) return data.detail;

    const messages = Object.entries(data).flatMap(([field, value]) => {
      const fieldMessages = Array.isArray(value) ? value : [value];

      return fieldMessages.map((message) =>
        typeof message === "string"
          ? `${field.replaceAll("_", " ")}: ${message}`
          : `${field}: Invalid value`
      );
    });

    return messages.join(" ") || "Unable to place your order.";
  };

  // Form submission handler: Validates then triggers confirmation dialog
  const handlePreOrderReview = (event) => {
    event.preventDefault();

    if (!items.length) {
      setError("Your shopping bag is empty.");
      return;
    }

    if (!/^[0-9]{10}$/.test(form.phone.trim())) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (!/^[0-9]{6}$/.test(form.pincode.trim())) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }

    setError("");
    setShowReviewDialog(true);
  };

  // Final order submission confirmed via Dialog Box
  const executePlaceOrder = async () => {
    setPlacingOrder(true);
    setError("");

    try {
      const response = await api.post("orders/", {
        ...form,
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        landmark: form.landmark.trim(),
        payment_method: "cod",
      });

      setOrder(response.data);
      setItems([]);
      setShowReviewDialog(false);

      localStorage.setItem("customer_cart_count", "0");

      window.dispatchEvent(
        new CustomEvent("customerCartChanged", {
          detail: { count: 0 },
        })
      );
    } catch (err) {
      setShowReviewDialog(false);
      setError(getErrorMessage(err.response?.data));
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <main className="chk-luxe-page">
        <div className="chk-luxe-loading">
          <div className="chk-luxe-spinner" />
          <p>Preparing your Atelier checkout...</p>
        </div>
      </main>
    );
  }

  // Success Confirmation Screen
  if (order) {
    return (
      <main className="chk-luxe-page">
        <section className="chk-success-card">
          <div className="chk-success-crest">
            <CheckCircle2 size={44} />
          </div>

          <span className="chk-eyebrow">ÉLAN BOYS ATELIER</span>
          <h1>Order Confirmed & Reserved</h1>

          <p className="chk-success-subtext">
            Thank you for shopping with us. Your boys' shirts are being prepared with artisanal care and will be dispatched shortly.
          </p>

          <div className="chk-order-token">
            <span>OFFICIAL ORDER NUMBER</span>
            <strong>{order.order_number}</strong>
          </div>

          <div className="chk-receipt-grid">
            <div className="chk-receipt-item">
              <span>Order Total</span>
              <strong className="gold-text">{formatPrice(order.total_amount)}</strong>
            </div>

            <div className="chk-receipt-item">
              <span>Payment Mode</span>
              <strong>Cash on Delivery (COD)</strong>
            </div>

            <div className="chk-receipt-item">
              <span>Fulfillment Status</span>
              <strong className="status-badge">{order.status || "Pending Processing"}</strong>
            </div>
          </div>

          <div className="chk-success-actions">
            <Link to="/my-orders" className="btn-gold-action">
              <Package size={16} />
              <span>VIEW MY ORDERS</span>
            </Link>

            <Link to="/shop" className="btn-dark-action">
              <span>EXPLORE MORE SHIRTS</span>
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (!items.length) {
    return (
      <main className="chk-luxe-page">
        <section className="chk-empty-card">
          <div className="chk-empty-crest">
            <ShoppingBag size={38} />
          </div>

          <span className="chk-eyebrow">ÉLAN SHOPPING BAG</span>
          <h1>Your Bag is Empty</h1>
          <p>Select tailored boys' shirts and apparel from our collection before proceeding to checkout.</p>

          <Link to="/shop" className="btn-gold-action">
            EXPLORE SHIRT COLLECTION
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="chk-luxe-page">
      <div className="chk-container">
        {/* Breadcrumb Header */}
        <div className="chk-header-block">
          <Link to="/cart" className="chk-back-btn">
            <ArrowLeft size={16} />
            <span>RETURN TO BAG</span>
          </Link>

          <div className="chk-gold-chip">
            <Sparkles size={13} />
            <span>ÉLAN BOYS COUTURE</span>
          </div>

          <h1>Secure Atelier Checkout</h1>
          <p>Finalize your delivery destination for expedited dispatch.</p>
        </div>

        {error && (
          <div className="chk-error-toast" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <form className="chk-grid-layout" onSubmit={handlePreOrderReview}>
          {/* Main Delivery & Payment Details Form */}
          <div className="chk-form-column">
            {/* Step 01: Delivery Information */}
            <section className="chk-card-section">
              <div className="chk-section-head">
                <div className="step-tag">01</div>
                <div>
                  <span className="step-kicker">STEP 01 OF 02</span>
                  <h2>Atelier Delivery Address</h2>
                </div>
              </div>

              {profileLoaded && (
                <div className="chk-saved-note">
                  <ShieldCheck size={16} />
                  <span>Your saved profile coordinates have been automatically filled. You can modify any field below.</span>
                </div>
              )}

              <div className="chk-inputs-grid">
                <div className="chk-input-wrap full">
                  <label htmlFor="full_name">RECIPIENT FULL NAME *</label>
                  <div className="chk-field-box">
                    <UserRound size={16} className="field-icon" />
                    <input
                      id="full_name"
                      name="full_name"
                      value={form.full_name}
                      onChange={handleChange}
                      placeholder="e.g. Master Alexander Sterling"
                      maxLength={150}
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>

                <div className="chk-input-wrap">
                  <label htmlFor="phone">MOBILE PHONE (SMS UPDATES) *</label>
                  <div className="chk-field-box">
                    <Phone size={16} className="field-icon" />
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="10-digit mobile number"
                      maxLength={10}
                      pattern="[0-9]{10}"
                      inputMode="numeric"
                      autoComplete="tel"
                      required
                    />
                  </div>
                </div>

                <div className="chk-input-wrap">
                  <label htmlFor="email">EMAIL (DISPATCH RECEIPT)</label>
                  <div className="chk-field-box">
                    <Mail size={16} className="field-icon" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="client@luxury.com"
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="chk-input-wrap full">
                  <label htmlFor="address">RESIDENCE / STREET ADDRESS *</label>
                  <div className="chk-field-box textarea-box">
                    <MapPin size={16} className="field-icon" />
                    <textarea
                      id="address"
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      placeholder="House / Apartment number, building, street, area"
                      rows={3}
                      autoComplete="street-address"
                      required
                    />
                  </div>
                </div>

                <div className="chk-input-wrap">
                  <label htmlFor="city">CITY *</label>
                  <input
                    id="city"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    maxLength={100}
                    autoComplete="address-level2"
                    required
                  />
                </div>

                <div className="chk-input-wrap">
                  <label htmlFor="state">STATE / PROVINCE *</label>
                  <input
                    id="state"
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                    maxLength={100}
                    autoComplete="address-level1"
                    required
                  />
                </div>

                <div className="chk-input-wrap">
                  <label htmlFor="pincode">PIN CODE *</label>
                  <input
                    id="pincode"
                    name="pincode"
                    value={form.pincode}
                    onChange={handleChange}
                    placeholder="6-digit PIN code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    required
                  />
                </div>

                <div className="chk-input-wrap">
                  <label htmlFor="landmark">NOTABLE LANDMARK (OPTIONAL)</label>
                  <input
                    id="landmark"
                    name="landmark"
                    value={form.landmark}
                    onChange={handleChange}
                    placeholder="Near park, school, or club"
                    maxLength={150}
                  />
                </div>

                <div className="chk-input-wrap full">
                  <label htmlFor="customer_note">TAILORING / DELIVERY INSTRUCTIONS</label>
                  <textarea
                    id="customer_note"
                    name="customer_note"
                    value={form.customer_note}
                    onChange={handleChange}
                    placeholder="Special gift packaging, doorbell instructions, or timing preferences"
                    rows={2}
                  />
                </div>
              </div>
            </section>

            {/* Step 02: Payment Method */}
            <section className="chk-card-section">
              <div className="chk-section-head">
                <div className="step-tag">02</div>
                <div>
                  <span className="step-kicker">STEP 02 OF 02</span>
                  <h2>Payment Concierge</h2>
                </div>
              </div>

              <label className="chk-payment-card is-selected">
                <input
                  type="radio"
                  name="payment_method"
                  value="cod"
                  checked={form.payment_method === "cod"}
                  onChange={handleChange}
                />
                <span className="chk-custom-radio" />

                <div className="chk-payment-info">
                  <div className="payment-title-row">
                    <strong>Cash on Delivery (COD)</strong>
                    <span className="cod-badge">COMPLIMENTARY</span>
                  </div>
                  <small>
                    Inspect your signature ÉLAN gift packaging and boys' shirts upon arrival before making payment.
                  </small>
                </div>
              </label>
            </section>
          </div>

          {/* Sticky Luxury Order Summary Sidebar */}
          <aside className="chk-summary-column">
            <div className="chk-summary-card">
              <div className="chk-summary-head">
                <div>
                  <span className="summary-kicker">ÉLAN ATELIER</span>
                  <h2>Order Summary</h2>
                </div>
                <span className="item-count-chip">{totalQuantity} PIECES</span>
              </div>

              {/* Items List */}
              <div className="chk-items-scroll">
                {items.map((item) => {
                  const product = item.product || {};
                  const productName =
                    product.name || item.product_name || "Boys Tailored Shirt";
                  const image =
                    product.primary_image ||
                    product.image ||
                    product.image_url ||
                    item.product_image ||
                    "";
                  const lineTotal =
                    item.line_total ??
                    Number(item.unit_price || 0) * Number(item.quantity || 0);

                  return (
                    <div className="chk-item-row" key={item.id}>
                      <div className="chk-item-thumb">
                        {image ? (
                          <img src={image} alt={productName} loading="lazy" />
                        ) : (
                          <Shirt size={22} className="fallback-shirt" />
                        )}
                      </div>

                      <div className="chk-item-desc">
                        <strong className="item-name">{productName}</strong>
                        <span className="item-meta">
                          {item.selected_size ? `Size: ${item.selected_size} · ` : ""}
                          Qty: {item.quantity}
                        </span>
                      </div>

                      <strong className="item-price">{formatPrice(lineTotal)}</strong>
                    </div>
                  );
                })}
              </div>

              <div className="chk-divider-gold" />

              {/* Pricing breakdown */}
              <div className="chk-calc-block">
                <div className="calc-row">
                  <span>Subtotal</span>
                  <strong>{formatPrice(subtotal)}</strong>
                </div>

                <div className="calc-row">
                  <span>Shipping & Tailoring</span>
                  <span className="free-tag">Complimentary</span>
                </div>

                <div className="calc-row">
                  <span>Gift Packaging</span>
                  <span className="free-tag">Included</span>
                </div>
              </div>

              <div className="chk-total-row">
                <span>TOTAL DUE (COD)</span>
                <strong className="total-gold-num">{formatPrice(subtotal)}</strong>
              </div>

              {/* Action Button: Opens Review Dialog Box */}
              <button
                type="submit"
                className="btn-gold-order"
                disabled={placingOrder}
              >
                <Lock size={16} />
                <span>REVIEW & CONFIRM ORDER</span>
              </button>

              <div className="chk-security-footer">
                <div className="sec-item">
                  <ShieldCheck size={16} />
                  <span>Secure 256-Bit SSL</span>
                </div>
                <div className="sec-item">
                  <Truck size={16} />
                  <span>Express Dispatch</span>
                </div>
              </div>
            </div>
          </aside>
        </form>
      </div>

      {/* ======================================================== */}
      {/* ORDER REVIEW & CONFIRMATION DIALOG MESSAGE BOX MODAL    */}
      {/* ======================================================== */}
      {showReviewDialog && (
        <div
          className="chk-dialog-backdrop"
          onClick={() => !placingOrder && setShowReviewDialog(false)}
        >
          <div
            className="chk-dialog-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="review-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dialog-crest">
              <FileText size={28} />
            </div>

            <span className="dialog-kicker">CONFIRM ORDER DETAILS</span>
            <h3 id="review-dialog-title">Review Your Reservation</h3>

            <p className="dialog-explainer">
              Please double check your delivery address and contact information before final placement.
            </p>

            <div className="dialog-review-box">
              <div className="review-section">
                <span className="review-label">Deliver To</span>
                <strong>{form.full_name}</strong>
                <p>
                  {form.address}, {form.city}, {form.state} - {form.pincode}
                  {form.landmark ? ` (Landmark: ${form.landmark})` : ""}
                </p>
                <span className="contact-detail">Phone: {form.phone}</span>
                {form.email && <span className="contact-detail">Email: {form.email}</span>}
              </div>

              <div className="review-divider" />

              <div className="review-summary-totals">
                <div>
                  <span>Items</span>
                  <strong>{totalQuantity} Boys' Shirts</strong>
                </div>
                <div>
                  <span>Payment</span>
                  <strong>Cash on Delivery (COD)</strong>
                </div>
                <div className="grand-total">
                  <span>Grand Total</span>
                  <strong className="grand-price">{formatPrice(subtotal)}</strong>
                </div>
              </div>
            </div>

            <div className="dialog-buttons-row">
              <button
                type="button"
                className="btn-dialog-back"
                onClick={() => setShowReviewDialog(false)}
                disabled={placingOrder}
              >
                Edit Details
              </button>

              <button
                type="button"
                className="btn-dialog-place"
                onClick={executePlaceOrder}
                disabled={placingOrder}
              >
                {placingOrder ? (
                  <>
                    <span className="btn-spinner-gold" />
                    <span>Confirming...</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag size={16} />
                    <span>Confirm & Place Order</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
