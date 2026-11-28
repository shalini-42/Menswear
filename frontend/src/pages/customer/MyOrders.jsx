import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Package,
  ShoppingBag,
  CalendarDays,
  Truck,
  XCircle,
  RefreshCw,
  CheckCircle2,
  CreditCard,
  X,
  AlertCircle,
  Star,
  MessageSquare,
  Upload,
  Trash2,
  Sparkles,
  Shirt,
  ShieldAlert,
} from "lucide-react";

import api from "../../services/api";
import "./MyOrders.css";

function getErrorMessage(error) {
  const data = error?.response?.data;
  if (!data) return "Something went wrong. Please try again.";
  if (typeof data === "string") return data;

  if (data.detail) {
    return Array.isArray(data.detail) ? data.detail.join(", ") : data.detail;
  }

  return (
    Object.entries(data)
      .map(([key, value]) => {
        const message = Array.isArray(value)
          ? value.join(", ")
          : typeof value === "object"
          ? JSON.stringify(value)
          : String(value);
        return `${key}: ${message}`;
      })
      .join("\n") || "Something went wrong. Please try again."
  );
}

function getProductKey(product) {
  if (product && typeof product === "object") {
    return String(product.id ?? "");
  }
  return String(product ?? "");
}

function formatPrice(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getStatusClass(status) {
  return String(status || "pending")
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(" ", "-");
}

function getStatusLabel(status) {
  const labels = {
    pending: "Pending Verification",
    confirmed: "Confirmed by Atelier",
    processing: "Tailoring in Progress",
    shipped: "Dispatched & In Transit",
    out_for_delivery: "Out for Delivery",
    delivered: "Delivered Successfully",
    cancelled: "Cancelled",
    canceled: "Cancelled",
    returned: "Returned",
    refunded: "Refunded",
  };
  return labels[String(status || "").toLowerCase()] || status || "Pending";
}

function getOrderItems(order) {
  return (
    order.items ||
    order.order_items ||
    order.orderItems ||
    order.products ||
    []
  );
}

function getProductName(item) {
  return item.product_name || item.name || item.product?.name || "Boys Tailored Shirt";
}

function getProductImage(item) {
  return (
    item.product_image ||
    item.image ||
    item.product?.primary_image ||
    item.product?.image ||
    item.product?.images?.[0]?.image ||
    ""
  );
}

function getItemPrice(item) {
  return (
    item.unit_price ??
    item.price ??
    item.product_price ??
    item.product?.price ??
    0
  );
}

function getOrderTotal(order) {
  return (
    order.total_amount ??
    order.total ??
    order.grand_total ??
    order.final_amount ??
    0
  );
}

function getOrderNumber(order) {
  return order.order_number || order.order_id || `#${order.id}`;
}

function isDelivered(order) {
  return String(order.status || "").toLowerCase() === "delivered";
}

function canCancel(order) {
  return ["pending", "confirmed"].includes(
    String(order.status || "").toLowerCase()
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState("");

  const [customerReviews, setCustomerReviews] = useState({});

  // Dialog State 1: Cancel Order Confirmation Modal
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  // Dialog State 2: Review Product Modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewImages, setReviewImages] = useState([]);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const [toast, setToast] = useState(null);

  // Lock body scroll when any dialog box is open
  useEffect(() => {
    const isModalOpen = cancelTarget !== null || reviewTarget !== null;
    document.body.style.overflow = isModalOpen ? "hidden" : "unset";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (!cancelling) setCancelTarget(null);
        if (!reviewSubmitting) setReviewTarget(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [cancelTarget, reviewTarget, cancelling, reviewSubmitting]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const fetchOrders = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setPageError("");

      const response = await api.get("orders/");
      const data = response.data;

      const orderList = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
        ? data.results
        : Array.isArray(data?.orders)
        ? data.orders
        : [];

      setOrders(orderList);
    } catch (error) {
      console.error("Unable to fetch orders:", error);
      setPageError(getErrorMessage(error));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchMyReviews = useCallback(async () => {
    try {
      const response = await api.get("reviews/mine/");
      const data = response.data;

      const reviews = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
        ? data.results
        : [];

      const reviewMap = {};
      reviews.forEach((review) => {
        const key = getProductKey(review.product);
        if (!key) return;
        reviewMap[key] = {
          id: review.id,
          rating: review.rating,
          title: review.title,
          isApproved: review.is_approved === true,
        };
      });

      setCustomerReviews(reviewMap);
    } catch (error) {
      console.error("Unable to fetch customer reviews:", error);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    fetchMyReviews();
  }, [fetchOrders, fetchMyReviews]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchOrders(false);
    fetchMyReviews();
  };

  const statistics = useMemo(
    () => ({
      total: orders.length,
      delivered: orders.filter(isDelivered).length,
      active: orders.filter((order) =>
        [
          "pending",
          "confirmed",
          "processing",
          "shipped",
          "out_for_delivery",
        ].includes(String(order.status || "").toLowerCase())
      ).length,
    }),
    [orders]
  );

  const handleCancelOrder = async () => {
    if (!cancelTarget) return;

    try {
      setCancelling(true);
      await api.post(`orders/${cancelTarget.id}/cancel/`);

      setOrders((previous) =>
        previous.map((order) =>
          order.id === cancelTarget.id
            ? { ...order, status: "cancelled" }
            : order
        )
      );

      setCancelTarget(null);
      showToast("Your boys' shirt order has been cancelled successfully.");
    } catch (error) {
      console.error("Order cancellation failed:", error);
      showToast(getErrorMessage(error), "error");
    } finally {
      setCancelling(false);
    }
  };

  const openReviewForm = (item) => {
    const productId = getProductKey(item.product);
    if (!productId) {
      showToast("Shirt information is unavailable.", "error");
      return;
    }

    if (customerReviews[productId]) {
      showToast("You have already reviewed this shirt.", "error");
      return;
    }

    setReviewTarget(item);
    setReviewRating(5);
    setReviewTitle("");
    setReviewComment("");
    setReviewImages([]);
    setReviewError("");
  };

  const closeReviewForm = () => {
    if (reviewSubmitting) return;
    setReviewTarget(null);
    setReviewImages([]);
    setReviewError("");
  };

  const handleImageChange = (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    if (reviewImages.length + selectedFiles.length > 5) {
      setReviewError("Maximum of 5 photos can be uploaded.");
      event.target.value = "";
      return;
    }

    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    for (const file of selectedFiles) {
      if (!validTypes.includes(file.type)) {
        setReviewError("Only JPG, PNG and WEBP formats are supported.");
        event.target.value = "";
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setReviewError("Each image must be under 5MB in size.");
        event.target.value = "";
        return;
      }
    }

    setReviewError("");
    setReviewImages((previous) => [...previous, ...selectedFiles]);
    event.target.value = "";
  };

  const removeReviewImage = (index) => {
    setReviewImages((previous) =>
      previous.filter((_, imageIndex) => imageIndex !== index)
    );
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();

    if (!reviewTarget || reviewSubmitting) return;
    const productId = getProductKey(reviewTarget.product);

    if (!productId) {
      setReviewError("Product information is missing.");
      return;
    }
    if (!reviewTitle.trim()) {
      setReviewError("Please provide a title for your review.");
      return;
    }
    if (!reviewComment.trim()) {
      setReviewError("Please describe your experience with this shirt.");
      return;
    }

    const formData = new FormData();
    formData.append("product", productId);
    formData.append("rating", String(reviewRating));
    formData.append("title", reviewTitle.trim());
    formData.append("comment", reviewComment.trim());

    reviewImages.forEach((image) => {
      formData.append("images", image);
    });

    try {
      setReviewSubmitting(true);
      setReviewError("");

      const response = await api.post("reviews/", formData);
      const savedReview = response.data;

      setCustomerReviews((previous) => ({
        ...previous,
        [productId]: {
          id: savedReview.id,
          rating: savedReview.rating,
          title: savedReview.title,
          isApproved: savedReview.is_approved === true,
        },
      }));

      setReviewTarget(null);
      setReviewImages([]);
      showToast("Thank you! Your shirt review has been submitted for approval.");
      await fetchMyReviews();
    } catch (error) {
      console.error("Review submission failed:", error);
      const errorText = JSON.stringify(error.response?.data || {}).toLowerCase();

      if (errorText.includes("already reviewed")) {
        await fetchMyReviews();
        setReviewTarget(null);
        showToast("You have already submitted feedback for this shirt.");
      } else {
        setReviewError(getErrorMessage(error));
      }
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="ord-luxe-page">
        <div className="ord-container">
          <div className="ord-loading-state">
            <div className="ord-gold-spinner" />
            <p>Accessing your Atelier order history...</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="ord-luxe-page">
      <div className="ord-container">
        {/* Navigation Breadcrumb */}
        <Link to="/profile" className="ord-back-link">
          <ArrowLeft size={16} />
          <span>RETURN TO PROFILE</span>
        </Link>

        {/* Header Block */}
        <div className="ord-header-row">
          <div>
            <div className="ord-gold-chip">
              <Sparkles size={13} />
              <span>ÉLAN ORDER CONCIERGE</span>
            </div>
            <h1>Bespoke Orders & History</h1>
            <p>Review real-time shipping tracking, past orders, and leave shirt fit reviews.</p>
          </div>

          <button
            type="button"
            className="ord-refresh-btn"
            onClick={handleRefresh}
            disabled={refreshing}
            title="Refresh order status"
          >
            <RefreshCw size={15} className={refreshing ? "spinning" : ""} />
            <span>{refreshing ? "Syncing..." : "Sync Orders"}</span>
          </button>
        </div>

        {/* Metric Cards Deck */}
        <div className="ord-stats-deck">
          <div className="ord-stat-card">
            <div className="stat-icon-wrap">
              <ShoppingBag size={20} />
            </div>
            <div className="stat-copy">
              <strong>{statistics.total}</strong>
              <span>Total Orders</span>
            </div>
          </div>

          <div className="ord-stat-card active-card">
            <div className="stat-icon-wrap active-icon">
              <Truck size={20} />
            </div>
            <div className="stat-copy">
              <strong>{statistics.active}</strong>
              <span>In Transit / Active</span>
            </div>
          </div>

          <div className="ord-stat-card delivered-card">
            <div className="stat-icon-wrap delivered-icon">
              <CheckCircle2 size={20} />
            </div>
            <div className="stat-copy">
              <strong>{statistics.delivered}</strong>
              <span>Delivered to Wardrobe</span>
            </div>
          </div>
        </div>

        {pageError && (
          <div className="ord-error-toast" role="alert">
            <AlertCircle size={18} />
            <span>{pageError}</span>
          </div>
        )}

        {/* Empty State */}
        {!pageError && orders.length === 0 ? (
          <section className="ord-empty-state">
            <div className="empty-crest-ring">
              <Shirt size={44} strokeWidth={1.4} />
            </div>
            <h2>No Orders in Your Archive</h2>
            <p>
              Your wardrobe is waiting. Discover our collection of boys' luxury linen, crisp oxford shirts, and party-wear button-downs.
            </p>
            <Link to="/shop" className="btn-gold-explore">
              <ShoppingBag size={17} />
              <span>Explore Shirt Collection</span>
            </Link>
          </section>
        ) : (
          <section className="ord-history-list">
            <div className="ord-list-header">
              <h2>Archived Reservations</h2>
              <span className="order-tally-pill">{orders.length} Records</span>
            </div>

            {orders.map((order) => {
              const items = getOrderItems(order);

              return (
                <article className="ord-order-card" key={order.id}>
                  {/* Card Header */}
                  <div className="ord-card-topbar">
                    <div className="ord-token-group">
                      <span className="token-label">RESERVATION TOKEN</span>
                      <strong className="token-number">{getOrderNumber(order)}</strong>
                    </div>

                    <div className={`ord-status-pill status-${getStatusClass(order.status)}`}>
                      <span className="status-dot" />
                      <span>{getStatusLabel(order.status)}</span>
                    </div>
                  </div>

                  {/* Order Metadata Row */}
                  <div className="ord-meta-row">
                    <div className="meta-cell">
                      <CalendarDays size={16} className="meta-icon" />
                      <div>
                        <span className="cell-label">ORDER DATE</span>
                        <strong>{formatDate(order.created_at || order.order_date)}</strong>
                      </div>
                    </div>

                    <div className="meta-cell">
                      <CreditCard size={16} className="meta-icon" />
                      <div>
                        <span className="cell-label">PAYMENT MODE</span>
                        <strong>{order.payment_method?.toUpperCase() || "CASH ON DELIVERY"}</strong>
                      </div>
                    </div>

                    <div className="meta-cell">
                      <Package size={16} className="meta-icon" />
                      <div>
                        <span className="cell-label">TOTAL AMOUNT</span>
                        <strong className="gold-price">{formatPrice(getOrderTotal(order))}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="ord-items-container">
                    {items.map((item, index) => {
                      const productId = getProductKey(item.product);
                      const reviewInfo = customerReviews[productId];
                      const image = getProductImage(item);

                      return (
                        <div
                          className="ord-product-line"
                          key={item.id || `${order.id}-${productId}-${index}`}
                        >
                          <div className="ord-thumb-frame">
                            {image ? (
                              <img
                                src={image}
                                alt={getProductName(item)}
                                loading="lazy"
                                onError={(event) => {
                                  event.currentTarget.style.display = "none";
                                  event.currentTarget.parentElement?.classList.add("failed");
                                }}
                              />
                            ) : (
                              <Shirt size={22} className="fallback-shirt" />
                            )}
                          </div>

                          <div className="ord-product-details">
                            <strong className="shirt-name">{getProductName(item)}</strong>

                            <div className="shirt-attributes">
                              {(item.size || item.selected_size) && (
                                <span className="attr-pill">
                                  Size: {item.size || item.selected_size}
                                </span>
                              )}
                              {(item.color || item.selected_color) && (
                                <span className="attr-pill">
                                  Color: {item.color || item.selected_color}
                                </span>
                              )}
                              <span className="attr-pill">Qty: {item.quantity || 1}</span>
                            </div>

                            <strong className="item-line-price">
                              {formatPrice(
                                Number(getItemPrice(item)) * Number(item.quantity || 1)
                              )}
                            </strong>
                          </div>

                          {/* Review Action for Delivered Orders */}
                          {isDelivered(order) && productId && (
                            <div className="ord-review-cell">
                              {reviewInfo ? (
                                <div
                                  className={`review-badge-submitted ${
                                    reviewInfo.isApproved ? "approved" : "pending"
                                  }`}
                                >
                                  <CheckCircle2 size={14} />
                                  <span>
                                    {reviewInfo.isApproved ? "Review Published" : "Review Submitted"}
                                  </span>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  className="btn-gold-review"
                                  onClick={() => openReviewForm(item)}
                                >
                                  <Star size={14} />
                                  <span>Write Shirt Review</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="ord-card-footer">
                    <div className="footer-price-wrap">
                      <span>Grand Total:</span>
                      <strong className="footer-price">{formatPrice(getOrderTotal(order))}</strong>
                    </div>

                    <div className="footer-actions-cluster">
                      <Link
                        to={`/my-orders/${order.id}`}
                        className="btn-view-details"
                      >
                        <span>View Details</span>
                        <ArrowRight size={15} />
                      </Link>

                      {canCancel(order) && (
                        <button
                          type="button"
                          className="btn-cancel-order"
                          onClick={() => setCancelTarget(order)}
                        >
                          <XCircle size={15} />
                          <span>Cancel Order</span>
                        </button>
                      )}

                      {String(order.status || "").toLowerCase() === "shipped" && (
                        <span className="status-note shipped">
                          <Truck size={15} />
                          <span>Dispatched via Express Courier</span>
                        </span>
                      )}

                      {isDelivered(order) && (
                        <span className="status-note delivered">
                          <CheckCircle2 size={15} />
                          <span>Delivered to Recipient</span>
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      {/* ======================================================== */}
      {/* 1. CANCEL ORDER CONFIRMATION DIALOG MESSAGE BOX MODAL    */}
      {/* ======================================================== */}
      {cancelTarget && (
        <div
          className="ord-dialog-backdrop"
          onClick={() => !cancelling && setCancelTarget(null)}
        >
          <div
            className="ord-dialog-modal cancel-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cancel-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="dialog-close-corner"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>

            <div className="dialog-crest alert">
              <ShieldAlert size={28} />
            </div>

            <span className="dialog-kicker">CANCELLATION CONFIRMATION</span>
            <h3 id="cancel-dialog-title">Cancel Reservation?</h3>

            <p className="dialog-explanation">
              Are you sure you wish to cancel order <strong>{getOrderNumber(cancelTarget)}</strong>? Once revoked, tailored inventory is returned to the public atelier and this action cannot be reversed.
            </p>

            <div className="dialog-actions-row">
              <button
                type="button"
                className="btn-dialog-back"
                onClick={() => setCancelTarget(null)}
                disabled={cancelling}
              >
                Keep Order
              </button>

              <button
                type="button"
                className="btn-dialog-destructive"
                onClick={handleCancelOrder}
                disabled={cancelling}
              >
                {cancelling ? "Revoking Order..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. WRITE SHIRT REVIEW DIALOG MESSAGE BOX MODAL           */}
      {/* ======================================================== */}
      {reviewTarget && (
        <div className="ord-dialog-backdrop" onClick={closeReviewForm}>
          <div
            className="ord-dialog-modal review-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dialog-header-banner">
              <div>
                <span className="dialog-kicker">ATELIER FEEDBACK</span>
                <h3 id="review-dialog-title">Review Your Shirt</h3>
                <p className="dialog-item-tag">{getProductName(reviewTarget)}</p>
              </div>

              <button
                type="button"
                className="dialog-close-corner invert"
                onClick={closeReviewForm}
                disabled={reviewSubmitting}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="dialog-form-body">
              {/* Star Rating Selection */}
              <div className="review-input-group rating-card">
                <label className="field-title">Rating (1 to 5 Stars) *</label>
                <div className="stars-row">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`star-pick ${star <= reviewRating ? "active" : ""}`}
                      onClick={() => setReviewRating(star)}
                      aria-label={`${star} star${star > 1 ? "s" : ""}`}
                    >
                      <Star
                        size={28}
                        fill={star <= reviewRating ? "currentColor" : "none"}
                      />
                    </button>
                  ))}
                  <span className="rating-tag">
                    {[
                      "",
                      "Needs Work",
                      "Fair",
                      "Good Everyday",
                      "Great Fit & Quality",
                      "Exquisite Shirt! (5/5)",
                    ][reviewRating]}
                  </span>
                </div>
              </div>

              {/* Title Field */}
              <div className="review-input-group">
                <label htmlFor="rev-title" className="field-title">Headline *</label>
                <input
                  id="rev-title"
                  type="text"
                  placeholder="e.g. Crisp collar, breathable cotton fabric!"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  maxLength={150}
                  required
                />
              </div>

              {/* Comment Field */}
              <div className="review-input-group">
                <label htmlFor="rev-comment" className="field-title">Detailed Feedback *</label>
                <textarea
                  id="rev-comment"
                  placeholder="Describe sleeve length, fit on shoulders, wash durability, and how your son liked it..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={4}
                  required
                />
              </div>

              {/* Photo Upload Dropzone */}
              <div className="review-input-group">
                <label className="field-title">Attach Photos (Optional)</label>
                <label className="review-dropzone">
                  <Upload size={20} className="dropzone-icon" />
                  <div className="dropzone-copy">
                    <strong>Select Photos</strong>
                    <small>JPG, PNG or WEBP · Up to 5 photos · 5MB each</small>
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleImageChange}
                    disabled={reviewImages.length >= 5}
                    className="visually-hidden-input"
                  />
                </label>

                {reviewImages.length > 0 && (
                  <div className="review-preview-thumbnails">
                    {reviewImages.map((file, index) => (
                      <div className="preview-chip" key={`${file.name}-${index}`}>
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`Upload preview ${index + 1}`}
                        />
                        <button
                          type="button"
                          className="chip-remove-btn"
                          onClick={() => removeReviewImage(index)}
                          aria-label="Remove image"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {reviewError && (
                <div className="review-dialog-error">
                  <AlertCircle size={16} />
                  <span>{reviewError}</span>
                </div>
              )}

              {/* Modal Actions */}
              <div className="dialog-button-actions">
                <button
                  type="button"
                  className="btn-dialog-back"
                  onClick={closeReviewForm}
                  disabled={reviewSubmitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn-dialog-gold"
                  disabled={reviewSubmitting}
                >
                  {reviewSubmitting ? (
                    <>
                      <span className="spinner-gold" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <MessageSquare size={16} />
                      <span>Submit Shirt Review</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`ord-floating-toast ${toast.type}`} role="status">
          {toast.type === "success" ? (
            <CheckCircle2 size={18} className="toast-icon success" />
          ) : (
            <AlertCircle size={18} className="toast-icon error" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss toast"
          >
            <X size={15} />
          </button>
        </div>
      )}
    </main>
  );
}
