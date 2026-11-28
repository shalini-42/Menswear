import { useEffect, useState } from "react";
import {
  Star,
  ThumbsUp,
  Camera,
  Trash2,
  Pencil,
  X,
  Send,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Shirt,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "./ProductReviews.css";

const getErrorMessage = (error) => {
  const data = error.response?.data;
  if (!data) return "Something went wrong. Please try again.";
  if (typeof data === "string") return data;
  return Object.values(data).flat().join(" ");
};

const RATING_DESCRIPTIONS = {
  1: "Poor fit or fabric",
  2: "Needs better stitching",
  3: "Good everyday shirt",
  4: "Great fit & stylish look!",
  5: "Top-tier shirt! Perfect fit & feel",
};

function Stars({ value = 0, onChange, size = 18, interactive = false }) {
  const [hoverVal, setHoverVal] = useState(0);
  const activeRating = hoverVal || value;

  return (
    <div
      className={`bwg-stars ${interactive ? "is-interactive" : ""}`}
      onMouseLeave={() => interactive && setHoverVal(0)}
    >
      {[1, 2, 3, 4, 5].map((starNum) => {
        const isFilled = starNum <= activeRating;
        return (
          <button
            key={starNum}
            type="button"
            disabled={!onChange}
            onClick={() => onChange?.(starNum)}
            onMouseEnter={() => interactive && setHoverVal(starNum)}
            aria-label={`${starNum} of 5 stars`}
            className={`bwg-star-btn ${isFilled ? "active" : ""}`}
          >
            <Star
              size={size}
              className="bwg-star-icon"
              fill={isFilled ? "currentColor" : "none"}
            />
          </button>
        );
      })}
    </div>
  );
}

export default function ProductReviews({ productId }) {
  const { user } = useAuth();

  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);

  // Modals & Dialog State
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [deleteReviewId, setDeleteReviewId] = useState(null);
  const [deletingReview, setDeletingReview] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  // Filter
  const [filter, setFilter] = useState("newest");

  const isCustomer = user?.role === "customer";

  // Lock background scroll when any dialog box is open
  useEffect(() => {
    const isModalOpen = showFormModal || deleteReviewId !== null || selectedPhoto !== null;
    document.body.style.overflow = isModalOpen ? "hidden" : "unset";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (showFormModal) resetForm();
        if (deleteReviewId) setDeleteReviewId(null);
        if (selectedPhoto) setSelectedPhoto(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showFormModal, deleteReviewId, selectedPhoto]);

  const loadReviews = async () => {
    try {
      setLoading(true);
      setError("");

      const [reviewResponse, summaryResponse] = await Promise.all([
        api.get("reviews/", {
          params: {
            product: productId,
            ordering: filter,
          },
        }),
        api.get("reviews/summary/", {
          params: { product: productId },
        }),
      ]);

      const reviewData = reviewResponse.data;
      setReviews(Array.isArray(reviewData) ? reviewData : reviewData.results || []);
      setSummary(summaryResponse.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId) {
      loadReviews();
    }
  }, [productId, filter]);

  const resetForm = () => {
    setRating(5);
    setTitle("");
    setComment("");
    imagePreviews.forEach((item) => URL.revokeObjectURL(item.url));
    setImages([]);
    setImagePreviews([]);
    setEditingReview(null);
    setShowFormModal(false);
  };

  const startEdit = (review) => {
    setEditingReview(review);
    setRating(review.rating);
    setTitle(review.title || "");
    setComment(review.comment || "");
    setImages([]);
    setImagePreviews([]);
    setShowFormModal(true);
    setError("");
    setMessage("");
  };

  const handleImageChange = (event) => {
    const selected = Array.from(event.target.files || []);

    if (images.length + selected.length > 5) {
      setError("You can upload a maximum of 5 photos.");
      event.target.value = "";
      return;
    }

    const invalid = selected.find(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024
    );

    if (invalid) {
      setError("Please use JPG, PNG or WEBP images up to 5 MB each.");
      event.target.value = "";
      return;
    }

    setError("");
    const newCombined = [...images, ...selected];
    setImages(newCombined);

    const newPreviews = selected.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setImagePreviews((prev) => [...prev, ...newPreviews]);
    event.target.value = "";
  };

  const removeSelectedImage = (indexToRemove) => {
    URL.revokeObjectURL(imagePreviews[indexToRemove]?.url);
    setImagePreviews((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!user) {
      setError("Please sign in to write a review.");
      return;
    }

    if (!isCustomer) {
      setError("Only customer accounts can submit reviews.");
      return;
    }

    if (!rating || !comment.trim()) {
      setError("Please provide a rating and review comment.");
      return;
    }

    const formData = new FormData();
    formData.append("product", productId);
    formData.append("rating", rating);
    formData.append("title", title);
    formData.append("comment", comment);

    images.forEach((file) => {
      formData.append("images", file);
    });

    try {
      setSubmitting(true);
      setError("");
      setMessage("");

      if (editingReview) {
        await api.patch(`reviews/${editingReview.id}/`, formData);
        setMessage("Your review has been updated!");
      } else {
        await api.post("reviews/", formData);
        setMessage("Your shirt review has been submitted for approval.");
      }

      resetForm();
      await loadReviews();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (reviewId) => {
    setDeleteReviewId(reviewId);
    setError("");
    setMessage("");
  };

  const confirmDeleteReview = async () => {
    if (!deleteReviewId || deletingReview) return;

    try {
      setDeletingReview(true);
      setError("");
      setMessage("");

      await api.delete(`reviews/${deleteReviewId}/`);
      setMessage("Your review has been removed.");
      setDeleteReviewId(null);
      await loadReviews();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingReview(false);
    }
  };

  const handleHelpful = async (reviewId) => {
    if (!user) {
      setError("Please sign in to mark a review as helpful.");
      return;
    }

    try {
      setError("");
      await api.post(`reviews/${reviewId}/helpful/`);
      await loadReviews();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const average = Number(summary?.average_rating || 0);
  const total = Number(summary?.total_reviews || 0);
  const distribution = summary?.distribution || {};

  const getPercentage = (number) => {
    if (!total) return 0;
    return (Number(distribution[number] || 0) / total) * 100;
  };

  return (
    <section className="bwg-reviews-root" id="reviews">
      {/* Toast Alert Messages */}
      {error && (
        <div className="bwg-toast error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}

      {message && (
        <div className="bwg-toast success" role="status">
          <CheckCircle2 size={18} />
          <span>{message}</span>
          <button type="button" onClick={() => setMessage("")} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}

      {/* Hero Reviews Card (Black, White, Gold) */}
      <div className="bwg-summary-card">
        <div className="bwg-brand-column">
          <div className="bwg-gold-pill">
            <Sparkles size={13} />
            <span>BOYS SHIRT VERIFIED REVIEWS</span>
          </div>
          <h2 className="bwg-title">Customer Feedback & Fit</h2>
          <p className="bwg-subtitle">
            Authentic fit reports, fabric durability notes, and styling reviews from our boys' shirt collections.
          </p>

          <div className="bwg-action-row">
            {isCustomer ? (
              <button
                type="button"
                className="bwg-btn-gold"
                onClick={() => {
                  setError("");
                  setMessage("");
                  setShowFormModal(true);
                }}
              >
                <Pencil size={16} />
                Write a Review
              </button>
            ) : !user ? (
              <div className="bwg-guest-card">
                <span>Own this shirt?</span>
                <Link to="/login" className="bwg-gold-link">
                  Sign in to review
                </Link>
              </div>
            ) : null}
          </div>
        </div>

        {/* Rating Scoreboard */}
        {summary && (
          <div className="bwg-score-panel">
            <div className="bwg-score-hero">
              <span className="bwg-big-score">{average.toFixed(1)}</span>
              <Stars value={Math.round(average)} size={22} />
              <span className="bwg-score-caption">
                {total} verified {total === 1 ? "review" : "reviews"}
              </span>
            </div>

            <div className="bwg-bars-list">
              {[5, 4, 3, 2, 1].map((number) => {
                const count = distribution[number] || 0;
                const pct = getPercentage(number);
                return (
                  <div className="bwg-bar-item" key={number}>
                    <span className="bwg-star-tag">{number} ★</span>
                    <div className="bwg-bar-rail">
                      <div className="bwg-bar-progress" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="bwg-count-tag">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Sorting & Filter Bar */}
      <div className="bwg-filter-bar">
        <div className="bwg-filter-label">
          Showing <strong>{reviews.length}</strong> of {total} shirt reviews
        </div>
        <div className="bwg-select-group">
          <label htmlFor="reviews-sort-by">Sort By:</label>
          <select
            id="reviews-sort-by"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="highest">Highest Rating (5★)</option>
            <option value="lowest">Lowest Rating</option>
            <option value="helpful">Most Helpful</option>
          </select>
        </div>
      </div>

      {/* Reviews Feed */}
      <div className="bwg-cards-stack">
        {loading ? (
          <div className="bwg-empty-box loading">
            <div className="bwg-spinner-gold" />
            <p>Loading boys shirt reviews...</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="bwg-empty-box">
            <div className="bwg-shirt-icon-circle">
              <Shirt size={32} />
            </div>
            <h3>No Reviews For This Shirt Yet</h3>
            <p>Be the first customer to share how this boys' shirt fits and feels!</p>
            {isCustomer && (
              <button
                type="button"
                className="bwg-btn-outline-gold"
                onClick={() => setShowFormModal(true)}
              >
                Add First Review
              </button>
            )}
          </div>
        ) : (
          reviews.map((review) => {
            const isOwner = Number(user?.id) === Number(review.user);
            const userInitial = (review.username || "B").charAt(0).toUpperCase();

            return (
              <article className="bwg-review-card" key={review.id}>
                <div className="bwg-card-top-row">
                  <div className="bwg-user-badge">
                    <div className="bwg-avatar">{userInitial}</div>
                    <div>
                      <div className="bwg-name-wrap">
                        <span className="bwg-author">{review.username || "Verified Customer"}</span>
                        {review.is_verified_purchase && (
                          <span className="bwg-verified-pill">
                            <CheckCircle2 size={12} /> Verified Purchase
                          </span>
                        )}
                      </div>
                      <time className="bwg-timestamp">
                        {new Date(review.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </time>
                    </div>
                  </div>

                  {isOwner && (
                    <div className="bwg-owner-buttons">
                      <button
                        type="button"
                        onClick={() => startEdit(review)}
                        title="Edit review"
                        className="bwg-icon-btn"
                        aria-label="Edit review"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(review.id)}
                        title="Delete review"
                        className="bwg-icon-btn delete"
                        aria-label="Delete review"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="bwg-rating-strip">
                  <Stars value={review.rating} size={16} />
                  <span className="bwg-score-badge">{review.rating}.0 / 5</span>
                </div>

                {review.title && <h4 className="bwg-review-headline">{review.title}</h4>}

                <p className="bwg-review-body">{review.comment}</p>

                {/* Photo Gallery Grid */}
                {review.images?.length > 0 && (
                  <div className="bwg-photos-grid">
                    {review.images.map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        className="bwg-photo-thumb"
                        onClick={() => setSelectedPhoto(img.image)}
                        title="Click to zoom image"
                      >
                        <img src={img.image} alt="Customer upload of shirt" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="bwg-card-bottom-row">
                  <button
                    type="button"
                    className={`bwg-btn-helpful ${review.has_voted_helpful ? "is-voted" : ""}`}
                    onClick={() => handleHelpful(review.id)}
                    disabled={isOwner}
                  >
                    <ThumbsUp size={14} />
                    <span>Helpful ({review.helpful_count || 0})</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* ======================================================== */}
      {/* 1. WRITE / EDIT REVIEW DIALOG MESSAGE BOX MODAL         */}
      {/* ======================================================== */}
      {showFormModal && isCustomer && (
        <div
          className="bwg-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) resetForm();
          }}
        >
          <div
            className="bwg-modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
          >
            {/* Modal Header */}
            <div className="bwg-modal-header">
              <div>
                <span className="bwg-modal-kicker">
                  {editingReview ? "UPDATE SHIRT FEEDBACK" : "BOYS SHIRT REVIEW"}
                </span>
                <h3 id="dialog-title">
                  {editingReview ? "Edit Your Review" : "Rate & Review This Shirt"}
                </h3>
              </div>
              <button
                type="button"
                onClick={resetForm}
                className="bwg-modal-close"
                aria-label="Close dialog"
                disabled={submitting}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="bwg-modal-body">
              {/* Interactive Star Rating Selector */}
              <div className="bwg-form-field bwg-rating-selector-card">
                <label className="bwg-input-label">How does this shirt rate? *</label>
                <div className="bwg-star-picker-line">
                  <Stars
                    value={rating}
                    onChange={setRating}
                    size={32}
                    interactive={true}
                  />
                  <span className="bwg-rating-phrase">
                    {RATING_DESCRIPTIONS[rating] || "Select rating"}
                  </span>
                </div>
              </div>

              {/* Title Field */}
              <div className="bwg-form-field">
                <label htmlFor="modal-shirt-title" className="bwg-input-label">
                  Review Headline
                </label>
                <input
                  id="modal-shirt-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                  placeholder="e.g. Crisp collar, soft cotton, looks sharp!"
                  className="bwg-input-text"
                />
              </div>

              {/* Comment Field */}
              <div className="bwg-form-field">
                <label htmlFor="modal-shirt-comment" className="bwg-input-label">
                  Detailed Review *
                </label>
                <textarea
                  id="modal-shirt-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={4}
                  placeholder="Describe shirt fit (true to size?), fabric breathability, color vibrancy after wash, and overall look..."
                  required
                  className="bwg-input-textarea"
                />
              </div>

              {/* Photos Uploader */}
              <div className="bwg-form-field">
                <label className="bwg-input-label">Add Shirt Photos (Optional)</label>
                <label className="bwg-dropzone">
                  <Camera size={22} className="bwg-gold-camera" />
                  <div className="bwg-dropzone-copy">
                    <strong>Upload Photos</strong>
                    <span>JPG, PNG or WEBP (Max 5 photos, 5MB each)</span>
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleImageChange}
                    className="bwg-hidden-file"
                  />
                </label>

                {/* Previews */}
                {imagePreviews.length > 0 && (
                  <div className="bwg-preview-grid">
                    {imagePreviews.map((item, idx) => (
                      <div className="bwg-preview-item" key={idx}>
                        <img src={item.url} alt="Upload preview" />
                        <button
                          type="button"
                          className="bwg-preview-drop"
                          onClick={() => removeSelectedImage(idx)}
                          aria-label="Remove photo"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bwg-info-note">
                <Shirt size={16} />
                <p>
                  Reviews are verified against genuine orders to help other parents and boys choose the right fit.
                </p>
              </div>

              {/* Modal Footer Buttons */}
              <div className="bwg-modal-footer">
                <button
                  type="button"
                  className="bwg-btn-cancel"
                  onClick={resetForm}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="bwg-btn-submit-gold"
                  disabled={submitting}
                >
                  <Send size={15} />
                  <span>
                    {submitting
                      ? "Submitting..."
                      : editingReview
                      ? "Update Review"
                      : "Submit Review"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. CONFIRM DELETE DIALOG MESSAGE BOX                    */}
      {/* ======================================================== */}
      {deleteReviewId && (
        <div
          className="bwg-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingReview) {
              setDeleteReviewId(null);
            }
          }}
        >
          <div
            className="bwg-modal-dialog bwg-delete-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="dialog-delete-title"
          >
            <div className="bwg-delete-icon-wrap">
              <Trash2 size={26} />
            </div>

            <h3 id="dialog-delete-title">Delete Review?</h3>
            <p className="bwg-delete-message">
              Are you sure you want to permanently delete this review? This action cannot be reversed.
            </p>

            <div className="bwg-modal-footer centered">
              <button
                type="button"
                className="bwg-btn-cancel"
                onClick={() => setDeleteReviewId(null)}
                disabled={deletingReview}
              >
                Keep Review
              </button>

              <button
                type="button"
                className="bwg-btn-danger"
                onClick={confirmDeleteReview}
                disabled={deletingReview}
              >
                {deletingReview ? "Deleting..." : "Delete Review"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. PHOTO LIGHTBOX ZOOM DIALOG                           */}
      {/* ======================================================== */}
      {selectedPhoto && (
        <div className="bwg-modal-backdrop lightbox" onClick={() => setSelectedPhoto(null)}>
          <div className="bwg-lightbox-frame" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="bwg-lightbox-close"
              onClick={() => setSelectedPhoto(null)}
              aria-label="Close photo"
            >
              <X size={24} />
            </button>
            <img src={selectedPhoto} alt="Enlarged customer review" />
          </div>
        </div>
      )}
    </section>
  );
}
