import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Star,
  Search,
  RefreshCw,
  Eye,
  Check,
  X,
  Trash2,
  MessageSquare,
  ShieldCheck,
  Clock,
  ThumbsUp,
  Image as ImageIcon,
  AlertTriangle,
  CircleAlert,
  Quote,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import "./AdminReviews.css";

const APPROVAL_FILTERS = [
  { value: "all", label: "All" },
  { value: "approved", label: "Approved" },
  { value: "pending", label: "Pending" },
];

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
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StarRating({ rating = 0, size = 15 }) {
  return (
    <div className="ar-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          fill={star <= rating ? "currentColor" : "none"}
        />
      ))}
    </div>
  );
}

function getCustomerName(review) {
  return review.username || "Customer";
}

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [approvalFilter, setApprovalFilter] = useState("all");

  const [selectedReview, setSelectedReview] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD REVIEWS
  const loadReviews = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("admin/reviews/");
      setReviews(getList(response.data));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  // toast disappears by itself
  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => setSuccess(""), 4200);
    return () => clearTimeout(timer);
  }, [success]);

  // Escape closes the top-most layer
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (error) setError("");
      else if (deleteTarget && !saving) setDeleteTarget(null);
      else if (selectedReview) setSelectedReview(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [error, deleteTarget, selectedReview, saving]);

  // lock page scroll while a modal is open
  useEffect(() => {
    const locked = selectedReview || deleteTarget || error;
    const previous = document.body.style.overflow;
    if (locked) document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [selectedReview, deleteTarget, error]);

  // REVIEW STATISTICS
  const approvedCount = reviews.filter(
    (review) => review.is_approved
  ).length;

  const pendingCount = reviews.length - approvedCount;

  const averageRating = reviews.length
    ? (
        reviews.reduce((total, review) => total + Number(review.rating || 0), 0) /
        reviews.length
      ).toFixed(1)
    : "0.0";

  // SEARCH AND FILTER
  const filteredReviews = useMemo(() => {
    const value = search.trim().toLowerCase();

    return reviews.filter((review) => {
      const matchesSearch =
        !value ||
        [
          review.username,
          review.product_name,
          review.title,
          review.comment,
        ].some((item) => item?.toLowerCase().includes(value));

      const matchesRating =
        ratingFilter === "all" ||
        String(review.rating) === ratingFilter;

      const matchesApproval =
        approvalFilter === "all" ||
        (approvalFilter === "approved" && review.is_approved) ||
        (approvalFilter === "pending" && !review.is_approved);

      return matchesSearch && matchesRating && matchesApproval;
    });
  }, [reviews, search, ratingFilter, approvalFilter]);

  // APPROVE OR REJECT REVIEW
  const handleApprovalChange = async (review) => {
    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const nextStatus = !review.is_approved;

    try {
      const response = await api.patch(
        `admin/reviews/${review.id}/`,
        {
          is_approved: nextStatus,
        }
      );

      const updatedReview = response.data;

      setReviews((previous) =>
        previous.map((item) =>
          item.id === review.id
            ? { ...item, ...updatedReview }
            : item
        )
      );

      setSelectedReview((previous) =>
        previous?.id === review.id
          ? { ...previous, ...updatedReview }
          : previous
      );

      setSuccess(
        nextStatus
          ? "Review approved successfully."
          : "Review rejected successfully."
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // DELETE REVIEW
  const handleDelete = async () => {
    if (!deleteTarget || saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await api.delete(`admin/reviews/${deleteTarget.id}/`);

      setReviews((previous) =>
        previous.filter((review) => review.id !== deleteTarget.id)
      );

      setSelectedReview((previous) =>
        previous?.id === deleteTarget.id ? null : previous
      );

      setDeleteTarget(null);
      setSuccess("Review deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openReviewDetails = async (review) => {
    setSelectedReview(review);

    try {
      const response = await api.get(`admin/reviews/${review.id}/`);
      setSelectedReview(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const closeDetails = () => {
    setSelectedReview(null);
  };

  return (
    <div className="ar-page">
      {/* ---------------- TOP BAR ---------------- */}
      <header className="ar-topbar">
        <Link to="/admin/dashboard" className="ar-back">
          <ArrowLeft size={17} />
          <span>Dashboard</span>
        </Link>

        <div className="ar-brand">
          <b>ÉLAN</b>
          <i>.</i>
          <small>Administration</small>
        </div>
      </header>

      <main className="ar-content">
        {/* ---------------- HERO ---------------- */}
        <section className="ar-hero">
          <div className="ar-hero-text">
            <span className="ar-eyebrow">Customer experience</span>
            <h1>Reviews</h1>
            <p>Monitor customer feedback and manage product reviews.</p>
          </div>

          <button
            className="ar-btn-gold"
            onClick={loadReviews}
            disabled={loading}
          >
            <RefreshCw size={17} className={loading ? "ar-spin" : ""} />
            Refresh
          </button>
        </section>

        {/* ---------------- STATS ---------------- */}
        <section className="ar-stats">
          <article>
            <span className="ar-stat-icon"><MessageSquare size={20} /></span>
            <div>
              <small>Total Reviews</small>
              <strong>{reviews.length}</strong>
              <em>Customer feedback</em>
            </div>
          </article>

          <article>
            <span className="ar-stat-icon"><ShieldCheck size={20} /></span>
            <div>
              <small>Approved</small>
              <strong>{approvedCount}</strong>
              <em>Visible to customers</em>
            </div>
          </article>

          <article>
            <span className="ar-stat-icon"><Clock size={20} /></span>
            <div>
              <small>Pending</small>
              <strong>{pendingCount}</strong>
              <em>Awaiting approval</em>
            </div>
          </article>

          <article>
            <span className="ar-stat-icon"><Star size={20} /></span>
            <div>
              <small>Average Rating</small>
              <strong>{averageRating}</strong>
              <em>Out of 5 stars</em>
            </div>
          </article>
        </section>

        {/* ---------------- REVIEW LIST ---------------- */}
        <section className="ar-panel">
          <div className="ar-toolbar">
            <div className="ar-toolbar-title">
              <h2>All Reviews</h2>
              <p>
                Showing {filteredReviews.length} of {reviews.length} reviews
              </p>
            </div>

            <div className="ar-controls">
              <div className="ar-search">
                <Search size={17} />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search customer or product..."
                />
              </div>

              <select
                className="ar-select"
                value={ratingFilter}
                onChange={(event) => setRatingFilter(event.target.value)}
                aria-label="Filter by rating"
              >
                <option value="all">All Ratings</option>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>
            </div>
          </div>

          <div className="ar-filters" role="tablist">
            {APPROVAL_FILTERS.map((item) => (
              <button
                key={item.value}
                role="tab"
                aria-selected={approvalFilter === item.value}
                className={approvalFilter === item.value ? "active" : ""}
                onClick={() => setApprovalFilter(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="ar-loading">
              <RefreshCw size={26} className="ar-spin" />
              <span>Loading customer reviews...</span>
            </div>
          ) : (
            <div className="ar-table-wrap">
              <table className="ar-table">
                <thead>
                  <tr>
                    <th>Review</th>
                    <th>Product</th>
                    <th>Rating</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredReviews.length === 0 ? (
                    <tr className="ar-empty-row">
                      <td colSpan="6">
                        <div className="ar-empty">
                          <span><MessageSquare size={30} /></span>
                          <h3>No reviews found</h3>
                          <p>Try changing your search or filters.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredReviews.map((review) => (
                      <tr key={review.id}>
                        <td data-label="Review" className="ar-cell-main">
                          <div className="ar-person">
                            <div className="ar-avatar">
                              {getCustomerName(review).charAt(0).toUpperCase()}
                            </div>

                            <div>
                              <strong>{review.title || "Customer review"}</strong>
                              <small>by @{getCustomerName(review)}</small>
                            </div>
                          </div>
                        </td>

                        <td data-label="Product">
                          <span className="ar-product">
                            {review.product_name || `Product #${review.product}`}
                          </span>
                        </td>

                        <td data-label="Rating">
                          <div className="ar-rating-cell">
                            <StarRating rating={review.rating} />
                            <small>{review.rating}/5</small>
                          </div>
                        </td>

                        <td data-label="Date">{formatDate(review.created_at)}</td>

                        <td data-label="Status">
                          <span
                            className={`ar-status ${
                              review.is_approved ? "approved" : "pending"
                            }`}
                          >
                            <i />
                            {review.is_approved ? "Approved" : "Pending"}
                          </span>
                        </td>

                        <td data-label="Actions" className="ar-cell-actions">
                          <div className="ar-actions">
                            <button
                              className="view"
                              onClick={() => openReviewDetails(review)}
                              title="View review"
                              aria-label="View review"
                            >
                              <Eye size={16} />
                            </button>

                            <button
                              className={review.is_approved ? "reject" : "approve"}
                              onClick={() => handleApprovalChange(review)}
                              disabled={saving}
                              title={
                                review.is_approved
                                  ? "Reject review"
                                  : "Approve review"
                              }
                              aria-label={
                                review.is_approved
                                  ? "Reject review"
                                  : "Approve review"
                              }
                            >
                              {review.is_approved ? (
                                <X size={16} />
                              ) : (
                                <Check size={16} />
                              )}
                            </button>

                            <button
                              className="delete"
                              onClick={() => setDeleteTarget(review)}
                              title="Delete review"
                              aria-label="Delete review"
                            >
                              <Trash2 size={16} />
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

      {/* ---------------- SUCCESS TOAST ---------------- */}
      {success && (
        <div className="ar-toast" role="status">
          <span className="ar-toast-icon"><Check size={16} /></span>
          <p>{success}</p>
          <button onClick={() => setSuccess("")} aria-label="Dismiss message">
            <X size={15} />
          </button>
          <i className="ar-toast-bar" />
        </div>
      )}

      {/* ---------------- REVIEW DETAILS MODAL ---------------- */}
      {selectedReview && (
        <div
          className="ar-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDetails();
          }}
        >
          <section
            className="ar-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ar-details-title"
          >
            <header className="ar-modal-header">
              <div className="ar-mark" aria-hidden="true">É</div>

              <div className="ar-modal-title">
                <span className="ar-eyebrow">Customer feedback</span>
                <h2 id="ar-details-title">Review Details</h2>
              </div>

              <button
                className="ar-modal-close"
                onClick={closeDetails}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </header>

            <div className="ar-modal-body">
              <div className="ar-detail-product">
                <small>Product</small>
                <strong>
                  {selectedReview.product_name ||
                    `Product #${selectedReview.product}`}
                </strong>
              </div>

              <div className="ar-detail-row">
                <div className="ar-detail-customer">
                  <div className="ar-avatar big">
                    {getCustomerName(selectedReview).charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <strong>@{getCustomerName(selectedReview)}</strong>
                    <small>{formatDate(selectedReview.created_at)}</small>
                  </div>
                </div>

                <div className="ar-detail-rating">
                  <StarRating rating={selectedReview.rating} size={18} />
                  <strong>{selectedReview.rating}/5</strong>
                </div>
              </div>

              <blockquote className="ar-quote">
                <Quote size={26} />
                {selectedReview.title && <h3>{selectedReview.title}</h3>}
                <p>{selectedReview.comment}</p>
              </blockquote>

              <div className="ar-badges">
                <span
                  className={`ar-status ${
                    selectedReview.is_approved ? "approved" : "pending"
                  }`}
                >
                  <i />
                  {selectedReview.is_approved ? "Approved" : "Pending"}
                </span>

                {selectedReview.is_verified_purchase && (
                  <span className="ar-verified">
                    <ShieldCheck size={14} />
                    Verified Purchase
                  </span>
                )}

                <span className="ar-helpful">
                  <ThumbsUp size={14} />
                  {selectedReview.helpful_count || 0} found this helpful
                </span>
              </div>

              {selectedReview.images?.length > 0 && (
                <div className="ar-images">
                  <h3>
                    <ImageIcon size={17} />
                    Customer Images
                  </h3>

                  <div className="ar-image-grid">
                    {selectedReview.images.map((item) => (
                      <a
                        key={item.id}
                        href={item.image}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <img src={item.image} alt="Customer review" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <footer className="ar-modal-footer">
              <button className="ar-btn-ghost" onClick={closeDetails}>
                Close
              </button>

              <button
                className={
                  selectedReview.is_approved ? "ar-btn-outline-gold" : "ar-btn-gold"
                }
                onClick={() => handleApprovalChange(selectedReview)}
                disabled={saving}
              >
                {selectedReview.is_approved ? "Reject Review" : "Approve Review"}
              </button>
            </footer>
          </section>
        </div>
      )}

      {/* ---------------- PREMIUM DIALOG: DELETE ---------------- */}
      {deleteTarget && (
        <div
          className="ar-dialog-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) setDeleteTarget(null);
          }}
        >
          <div
            className="ar-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="ar-del-title"
            aria-describedby="ar-del-text"
          >
            <div className="ar-dialog-inner">
              <div className="ar-seal">
                <span><AlertTriangle size={26} /></span>
              </div>

              <span className="ar-dialog-eyebrow">Review management</span>
              <h3 id="ar-del-title">Delete this review?</h3>
              <i className="ar-rule" aria-hidden="true" />

              <div className="ar-dialog-review">
                <StarRating rating={deleteTarget.rating} size={14} />
                <strong>{deleteTarget.title || "Customer review"}</strong>
                <small>by @{getCustomerName(deleteTarget)}</small>
              </div>

              <p id="ar-del-text">
                This review will be permanently deleted. This action cannot be
                undone.
              </p>

              <div className="ar-dialog-actions">
                <button
                  className="ar-btn-ghost"
                  onClick={() => setDeleteTarget(null)}
                  disabled={saving}
                  autoFocus
                >
                  Keep review
                </button>

                <button
                  className="ar-btn-gold"
                  onClick={handleDelete}
                  disabled={saving}
                >
                  {saving ? "Deleting..." : "Yes, delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- PREMIUM DIALOG: ERROR ---------------- */}
      {error && (
        <div
          className="ar-dialog-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setError("");
          }}
        >
          <div
            className="ar-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="ar-err-title"
            aria-describedby="ar-err-text"
          >
            <div className="ar-dialog-inner">
              <div className="ar-seal">
                <span><CircleAlert size={28} /></span>
              </div>

              <span className="ar-dialog-eyebrow">Error</span>
              <h3 id="ar-err-title">Something went wrong</h3>
              <i className="ar-rule" aria-hidden="true" />
              <p id="ar-err-text">{error}</p>

              <div className="ar-dialog-actions">
                <button
                  className="ar-btn-gold"
                  onClick={() => setError("")}
                  autoFocus
                >
                  Understood
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
