import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Heart,
  ShoppingBag,
  Trash2,
  ArrowRight,
  Package,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Shirt,
  X,
  AlertTriangle,
  Check,
} from "lucide-react";

import api from "../../services/api";
import "./Wishlist.css";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Wishlist() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);
  const [addingId, setAddingId] = useState(null);
  const [selectedSizes, setSelectedSizes] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Dialog State 1: Confirm Removal Modal
  const [removeTarget, setRemoveTarget] = useState(null);
  const removeDialogRef = useRef(null);
  const removeTriggerRef = useRef(null);

  // Dialog State 2: Added to Bag Success Modal
  const [addedItemSuccess, setAddedItemSuccess] = useState(null);
  const successDialogRef = useRef(null);
  const addTriggerRef = useRef(null);

  const updateWishlistCount = (count) => {
    localStorage.setItem("customer_wishlist_count", String(count));
    window.dispatchEvent(
      new CustomEvent("customerWishlistChanged", {
        detail: { count },
      })
    );
  };

  const updateCartCount = async () => {
    const response = await api.get("cart/");
    const cartItems = Array.isArray(response.data)
      ? response.data
      : response.data.results || [];

    const count = cartItems.reduce(
      (total, item) => total + Number(item.quantity || 0),
      0
    );

    localStorage.setItem("customer_cart_count", String(count));
    window.dispatchEvent(
      new CustomEvent("customerCartChanged", {
        detail: { count },
      })
    );
    return count;
  };

  const fetchWishlist = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("wishlist/");
      const wishlistItems = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setItems(wishlistItems);
      updateWishlistCount(wishlistItems.length);

      const initialSizes = {};
      wishlistItems.forEach((item) => {
        const sizes = item.product?.sizes || [];
        if (sizes.length === 1) {
          initialSizes[item.id] = sizes[0];
        }
      });

      setSelectedSizes(initialSizes);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load your saved shirts. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  // Focus Trapping & Restoration for Dialog Modals
  useEffect(() => {
    const isModalOpen = removeTarget !== null || addedItemSuccess !== null;
    document.body.style.overflow = isModalOpen ? "hidden" : "unset";

    let activeModal = null;
    if (removeTarget) {
      activeModal = removeDialogRef.current;
    } else if (addedItemSuccess) {
      activeModal = successDialogRef.current;
    }

    if (activeModal) {
      const focusables = activeModal.querySelectorAll(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        const timer = setTimeout(() => focusables[0].focus(), 30);

        const handleKeyDown = (e) => {
          if (e.key === "Escape") {
            setRemoveTarget(null);
            setAddedItemSuccess(null);
            return;
          }

          if (e.key === "Tab") {
            const currentFocusables = Array.from(
              activeModal.querySelectorAll(FOCUSABLE_SELECTOR)
            );
            if (currentFocusables.length === 0) return;

            const first = currentFocusables[0];
            const last = currentFocusables[currentFocusables.length - 1];

            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
          clearTimeout(timer);
          window.removeEventListener("keydown", handleKeyDown);
          document.body.style.overflow = "unset";
        };
      }
    } else {
      if (removeTriggerRef.current) {
        removeTriggerRef.current.focus();
        removeTriggerRef.current = null;
      } else if (addTriggerRef.current) {
        addTriggerRef.current.focus();
        addTriggerRef.current = null;
      }
    }
  }, [removeTarget, addedItemSuccess]);

  const promptRemove = (item, e) => {
    removeTriggerRef.current = e.currentTarget;
    setRemoveTarget(item);
  };

  const confirmRemove = async () => {
    if (!removeTarget) return;

    const itemId = removeTarget.id;
    const productName = removeTarget.product?.name || "Shirt";

    try {
      setRemovingId(itemId);
      setError("");
      setMessage("");

      await api.delete(`wishlist/${itemId}/`);

      const updatedItems = items.filter((item) => item.id !== itemId);
      setItems(updatedItems);
      updateWishlistCount(updatedItems.length);

      setRemoveTarget(null);
      setMessage(`${productName} removed from your saved collection.`);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to remove this shirt. Please try again."
      );
    } finally {
      setRemovingId(null);
    }
  };

  const handleAddToBag = async (item, e) => {
    const product = item.product;
    if (!product) return;

    addTriggerRef.current = e?.currentTarget;
    const sizes = Array.isArray(product.sizes) ? product.sizes : [];
    const selectedSize = selectedSizes[item.id] || "";

    setError("");
    setMessage("");

    if (Number(product.stock) <= 0) {
      setError(`${product.name} is currently out of stock.`);
      return;
    }

    if (sizes.length > 0 && !selectedSize) {
      setError(`Please select an age or collar size for ${product.name}.`);
      return;
    }

    try {
      setAddingId(item.id);

      await api.post("cart/", {
        product_id: product.id,
        quantity: 1,
        selected_size: selectedSize,
      });

      await updateCartCount();

      // Trigger luxury Added to Bag dialog modal
      setAddedItemSuccess({
        name: product.name,
        size: selectedSize,
        price: product.discount_price || product.price,
        image:
          product.images?.find((img) => img.is_primary)?.image ||
          product.images?.[0]?.image ||
          null,
      });
    } catch (err) {
      const data = err.response?.data;
      const detail =
        data?.detail ||
        data?.quantity?.[0] ||
        data?.selected_size?.[0] ||
        data?.non_field_errors?.[0] ||
        (typeof data === "string" ? data : "");

      setError(detail || "Unable to add this shirt. Please try again.");
    } finally {
      setAddingId(null);
    }
  };

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(price || 0));

  if (loading) {
    return (
      <main className="wsh-luxe-page">
        <div className="wsh-loading-wrap" role="status" aria-live="polite">
          <div className="wsh-gold-spinner" />
          <p>Opening your Atelier Wishlist Vault...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="wsh-luxe-page">
      {/* Header Banner */}
      <section className="wsh-hero-card">
        <div className="wsh-hero-content">
          <div className="wsh-gold-badge">
            <Sparkles size={12} />
            <span>ÉLAN PERSONAL CURATION</span>
          </div>

          <h1>Saved Wardrobe Pieces</h1>
          <p>Your curated selection of tailored boys' shirts, reserved for upcoming occasions and events.</p>
        </div>

        <div className="wsh-count-chip">
          <Heart size={16} className="gold-heart" />
          <span>
            {items.length} {items.length === 1 ? "SAVED SHIRT" : "SAVED SHIRTS"}
          </span>
        </div>
      </section>

      {/* Status Alerts */}
      {error && (
        <div className="wsh-status-alert error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button type="button" onClick={fetchWishlist} className="btn-alert-retry">
            <RefreshCw size={14} />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {message && (
        <div className="wsh-status-alert success" role="status">
          <CheckCircle2 size={18} />
          <span>{message}</span>
        </div>
      )}

      {/* Empty State */}
      {items.length === 0 ? (
        <section className="wsh-empty-card">
          <div className="wsh-empty-crest">
            <Heart size={36} strokeWidth={1.4} />
          </div>

          <span className="wsh-eyebrow">YOUR VAULT IS WAITING</span>
          <h2>No Saved Shirts Yet</h2>
          <p>
            You haven't reserved any tailored pieces yet. Discover our collection of crisp oxfords, linen casuals, and party button-downs.
          </p>

          <Link to="/shop" className="btn-wsh-explore">
            <span>Discover The Collection</span>
            <ArrowRight size={16} />
          </Link>
        </section>
      ) : (
        <section className="wsh-grid-section">
          <div className="wsh-grid">
            {items.map((item) => {
              const product = item.product;
              if (!product) return null;

              const image =
                product.images?.find((img) => img.is_primary)?.image ||
                product.images?.[0]?.image ||
                null;

              const price = Number(product.discount_price || product.price);
              const originalPrice = Number(product.price);
              const hasDiscount =
                product.discount_price !== null &&
                product.discount_price !== undefined &&
                Number(product.discount_price) < originalPrice;

              const outOfStock = Number(product.stock) <= 0;
              const sizes = Array.isArray(product.sizes) ? product.sizes : [];

              return (
                <article className="wsh-card" key={item.id}>
                  {/* Card Thumbnail Frame */}
                  <div className="wsh-thumb-frame">
                    <Link to={`/product/${product.slug}`} className="wsh-image-link">
                      {image ? (
                        <img src={image} alt={product.name} loading="lazy" />
                      ) : (
                        <div className="wsh-thumb-fallback">
                          <Shirt size={36} />
                          <span>ÉLAN ATELIER</span>
                        </div>
                      )}
                    </Link>

                    {/* Badges */}
                    <div className="wsh-badges-cluster">
                      {hasDiscount && (
                        <span className="wsh-badge sale">SALE</span>
                      )}
                      {outOfStock && (
                        <span className="wsh-badge out">OUT OF STOCK</span>
                      )}
                    </div>

                    {/* Quick Remove Trigger */}
                    <button
                      type="button"
                      className="wsh-remove-float-btn"
                      onClick={(e) => promptRemove(item, e)}
                      disabled={removingId === item.id}
                      aria-label={`Remove ${product.name} from wishlist`}
                      title="Remove from Wishlist"
                    >
                      {removingId === item.id ? (
                        <RefreshCw size={15} className="spinning" />
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  </div>

                  {/* Card Details */}
                  <div className="wsh-card-body">
                    <span className="wsh-category-tag">
                      {product.category_name || "ÉLAN BOYS ATELIER"}
                    </span>

                    <Link to={`/product/${product.slug}`} className="wsh-title-link">
                      <h3>{product.name}</h3>
                    </Link>

                    {/* Price Block */}
                    <div className="wsh-price-deck">
                      <strong className="current-price">{formatPrice(price)}</strong>
                      {hasDiscount && (
                        <del className="original-price">{formatPrice(originalPrice)}</del>
                      )}
                    </div>

                    {/* Stock Status Indicator */}
                    <div className="wsh-stock-pill">
                      <span
                        className={`status-dot ${outOfStock ? "unavailable" : "available"}`}
                      />
                      <span>
                        {outOfStock ? "Currently Reserved" : `${product.stock} available`}
                      </span>
                    </div>

                    {/* Size Selector dropdown */}
                    {!outOfStock && sizes.length > 0 && (
                      <div className="wsh-size-control">
                        <label htmlFor={`wsh-size-${item.id}`}>Collar / Age Size</label>
                        <select
                          id={`wsh-size-${item.id}`}
                          value={selectedSizes[item.id] || ""}
                          onChange={(e) =>
                            setSelectedSizes((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          aria-label={`Select size for ${product.name}`}
                        >
                          <option value="">Select size</option>
                          {sizes.map((sz) => (
                            <option key={sz} value={sz}>
                              {sz}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Card Actions */}
                    <div className="wsh-actions-cluster">
                      <button
                        type="button"
                        className="btn-wsh-add-bag"
                        onClick={(e) => handleAddToBag(item, e)}
                        disabled={outOfStock || addingId === item.id}
                      >
                        {addingId === item.id ? (
                          <>
                            <RefreshCw size={15} className="spinning" />
                            <span>Adding to Bag...</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag size={15} />
                            <span>Add to Shopping Bag</span>
                          </>
                        )}
                      </button>
                    </div>

                    <Link to={`/product/${product.slug}`} className="wsh-inspect-link">
                      <span>View Atelier Details</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom Manifesto Link */}
      <section className="wsh-bottom-card">
        <div>
          <span className="wsh-eyebrow">ÉLAN BESPOKE SERVICE</span>
          <h2>Crafted for Young Champions</h2>
          <p>Every shirt is designed with breathable fabrics and reinforced collars for lasting elegance.</p>
        </div>

        <Link to="/shop" className="btn-wsh-bottom-shop">
          <span>Continue Shopping</span>
          <ArrowRight size={16} />
        </Link>
      </section>

      {/* ======================================================== */}
      {/* 1. CONFIRM REMOVE DIALOG MESSAGE BOX MODAL               */}
      {/* ======================================================== */}
      {removeTarget && (
        <div
          className="wsh-dialog-backdrop"
          onClick={() => !removingId && setRemoveTarget(null)}
        >
          <div
            ref={removeDialogRef}
            className="wsh-dialog-modal remove-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="remove-title"
            aria-describedby="remove-desc"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="dialog-close-corner"
              onClick={() => setRemoveTarget(null)}
              disabled={removingId !== null}
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>

            <div className="dialog-alert-crest">
              <AlertTriangle size={28} />
            </div>

            <span className="dialog-kicker">REMOVE RESERVATION</span>
            <h2 id="remove-title">Remove from Wishlist?</h2>

            <p id="remove-desc" className="dialog-copy">
              Are you sure you want to remove <strong>{removeTarget.product?.name}</strong> from your personal wishlist? You can always save it again from the collection.
            </p>

            <div className="dialog-actions-row">
              <button
                type="button"
                className="btn-dialog-back"
                onClick={() => setRemoveTarget(null)}
                disabled={removingId !== null}
              >
                Keep Saved
              </button>

              <button
                type="button"
                className="btn-dialog-destructive"
                onClick={confirmRemove}
                disabled={removingId !== null}
              >
                {removingId ? "Removing..." : "Remove Shirt"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. ADDED TO BAG CONFIRMATION DIALOG MESSAGE BOX MODAL    */}
      {/* ======================================================== */}
      {addedItemSuccess && (
        <div
          className="wsh-dialog-backdrop"
          onClick={() => setAddedItemSuccess(null)}
        >
          <div
            ref={successDialogRef}
            className="wsh-dialog-modal bag-success-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bag-success-title"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="success-crest" aria-hidden="true">
              <CheckCircle2 size={36} />
            </div>

            <span className="dialog-kicker">SHOPPING BAG UPDATED</span>
            <h2 id="bag-success-title">Shirt Added to Your Bag</h2>

            <div className="bag-preview-tile">
              <div className="bag-preview-thumb">
                {addedItemSuccess.image ? (
                  <img src={addedItemSuccess.image} alt="" />
                ) : (
                  <Shirt size={24} />
                )}
              </div>
              <div className="bag-preview-info">
                <strong>{addedItemSuccess.name}</strong>
                {addedItemSuccess.size && (
                  <span className="bag-preview-size">Size: {addedItemSuccess.size}</span>
                )}
                <span className="bag-preview-price">
                  {formatPrice(addedItemSuccess.price)}
                </span>
              </div>
            </div>

            <div className="dialog-actions-row">
              <button
                type="button"
                className="btn-dialog-back"
                onClick={() => setAddedItemSuccess(null)}
              >
                Keep Browsing
              </button>

              <button
                type="button"
                className="btn-dialog-checkout"
                onClick={() => navigate("/cart")}
              >
                <ShoppingBag size={16} />
                <span>View Bag & Checkout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
