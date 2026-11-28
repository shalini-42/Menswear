import { useEffect, useRef, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  Package,
  ShieldCheck,
  Truck,
  ShoppingBag,
  Sparkles,
  Ruler,
  X,
  CheckCircle2,
  AlertCircle,
  Shirt,
  Info,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import ProductReviews from "../../components/common/ProductReviews";

import "./ProductDetails.css";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function ProductDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [updatingWishlist, setUpdatingWishlist] = useState(false);
  const [wishlistItemId, setWishlistItemId] = useState(null);

  // Dialog Modals State
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showCartSuccessModal, setShowCartSuccessModal] = useState(false);
  const [showAuthDialog, setShowAuthDialog] = useState(false);
  const [authDialogReason, setAuthDialogReason] = useState("");

  // Modal Container Refs for Focus Trapping
  const sizeGuideRef = useRef(null);
  const cartSuccessRef = useRef(null);
  const authDialogRef = useRef(null);

  // Trigger Refs for Focus Restoration
  const sizeGuideTriggerRef = useRef(null);
  const addToCartTriggerRef = useRef(null);
  const wishlistTriggerRef = useRef(null);
  const lastActiveTriggerRef = useRef(null);

  const [notice, setNotice] = useState({
    type: "",
    message: "",
  });

  const [error, setError] = useState("");

  // Accessible Focus Trapping & Restoration Controller
  useEffect(() => {
    const isAnyModalOpen = showSizeGuide || showCartSuccessModal || showAuthDialog;
    document.body.style.overflow = isAnyModalOpen ? "hidden" : "unset";

    let activeModalElement = null;

    if (showSizeGuide) {
      activeModalElement = sizeGuideRef.current;
    } else if (showCartSuccessModal) {
      activeModalElement = cartSuccessRef.current;
    } else if (showAuthDialog) {
      activeModalElement = authDialogRef.current;
    }

    if (activeModalElement) {
      // Focus initial interactive element within modal
      const focusables = activeModalElement.querySelectorAll(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        // Delay slightly for render stability
        const timeoutId = setTimeout(() => {
          focusables[0].focus();
        }, 30);

        const handleKeyDown = (e) => {
          if (e.key === "Escape") {
            setShowSizeGuide(false);
            setShowCartSuccessModal(false);
            setShowAuthDialog(false);
            return;
          }

          if (e.key === "Tab") {
            const currentFocusables = Array.from(
              activeModalElement.querySelectorAll(FOCUSABLE_SELECTOR)
            );
            if (currentFocusables.length === 0) return;

            const firstElement = currentFocusables[0];
            const lastElement = currentFocusables[currentFocusables.length - 1];

            if (e.shiftKey) {
              if (document.activeElement === firstElement) {
                e.preventDefault();
                lastElement.focus();
              }
            } else {
              if (document.activeElement === lastElement) {
                e.preventDefault();
                firstElement.focus();
              }
            }
          }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
          clearTimeout(timeoutId);
          window.removeEventListener("keydown", handleKeyDown);
          document.body.style.overflow = "unset";
        };
      }
    } else {
      // When all modals close, return focus to last active trigger element
      if (lastActiveTriggerRef.current) {
        lastActiveTriggerRef.current.focus();
        lastActiveTriggerRef.current = null;
      }
    }
  }, [showSizeGuide, showCartSuccessModal, showAuthDialog]);

  useEffect(() => {
    let active = true;

    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`products/${slug}/`);

        if (!active) return;

        const data = response.data;
        setProduct(data);

        const images = data.images || [];
        const primary = images.find((image) => image.is_primary);

        setSelectedImage(primary || images[0] || null);
        setSelectedSize(data.sizes?.[0] || "");
      } catch (err) {
        if (active) {
          setError(
            err.response?.status === 404
              ? "This tailored shirt could not be found."
              : "Unable to load this shirt from our atelier. Please try again."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProduct();

    return () => {
      active = false;
    };
  }, [slug]);

  // Load the customer's wishlist status for this product
  useEffect(() => {
    let active = true;

    const fetchWishlistStatus = async () => {
      if (!product?.id || user?.role !== "customer") {
        setWishlistItemId(null);
        return;
      }

      try {
        const response = await api.get("wishlist/");
        const items = Array.isArray(response.data)
          ? response.data
          : response.data.results || [];

        if (!active) return;

        const existingItem = items.find(
          (item) => Number(item.product?.id) === Number(product.id)
        );

        setWishlistItemId(existingItem?.id ?? null);

        localStorage.setItem(
          "customer_wishlist_count",
          String(items.length)
        );

        window.dispatchEvent(
          new CustomEvent("customerWishlistChanged", {
            detail: { count: items.length },
          })
        );
      } catch {
        if (active) setWishlistItemId(null);
      }
    };

    fetchWishlistStatus();

    return () => {
      active = false;
    };
  }, [product?.id, user?.role]);

  // Refresh and broadcast the shopping bag count
  const updateShoppingBagCount = async () => {
    try {
      const response = await api.get("cart/");

      const cartItems = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      const updatedCount = cartItems.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
      );

      localStorage.setItem("customer_cart_count", String(updatedCount));

      window.dispatchEvent(
        new CustomEvent("customerCartChanged", {
          detail: { count: updatedCount },
        })
      );
    } catch {
      const updatedCount =
        Number(localStorage.getItem("customer_cart_count") || 0) + 1;

      localStorage.setItem("customer_cart_count", String(updatedCount));

      window.dispatchEvent(
        new CustomEvent("customerCartChanged", {
          detail: { count: updatedCount },
        })
      );
    }
  };

  const handleWishlistToggle = async (e) => {
    setNotice({ type: "", message: "" });
    lastActiveTriggerRef.current = e?.currentTarget || wishlistTriggerRef.current;

    if (!user) {
      setAuthDialogReason("save this shirt to your personal wishlist");
      setShowAuthDialog(true);
      return;
    }

    if (user.role !== "customer") {
      setNotice({
        type: "error",
        message: "Please login with a customer account to use your wishlist.",
      });
      return;
    }

    if (!product?.id || updatingWishlist) return;

    try {
      setUpdatingWishlist(true);

      if (wishlistItemId) {
        await api.delete(`wishlist/${wishlistItemId}/`);
        setWishlistItemId(null);

        const response = await api.get("wishlist/");
        const items = Array.isArray(response.data)
          ? response.data
          : response.data.results || [];

        localStorage.setItem(
          "customer_wishlist_count",
          String(items.length)
        );

        window.dispatchEvent(
          new CustomEvent("customerWishlistChanged", {
            detail: { count: items.length },
          })
        );

        setNotice({
          type: "success",
          message: `${product.name} removed from your wishlist.`,
        });
      } else {
        const response = await api.post("wishlist/", {
          product_id: product.id,
        });

        setWishlistItemId(response.data.id);

        const listResponse = await api.get("wishlist/");
        const items = Array.isArray(listResponse.data)
          ? listResponse.data
          : listResponse.data.results || [];

        localStorage.setItem(
          "customer_wishlist_count",
          String(items.length)
        );

        window.dispatchEvent(
          new CustomEvent("customerWishlistChanged", {
            detail: { count: items.length },
          })
        );

        setNotice({
          type: "success",
          message: `${product.name} saved to your wishlist!`,
        });
      }
    } catch (err) {
      const message =
        err.response?.data?.detail ||
        "Unable to update your wishlist. Please try again.";

      setNotice({
        type: "error",
        message:
          typeof message === "string"
            ? message
            : "Unable to update your wishlist. Please try again.",
      });
    } finally {
      setUpdatingWishlist(false);
    }
  };

  const handleAddToCart = async (e) => {
    setNotice({ type: "", message: "" });
    lastActiveTriggerRef.current = e?.currentTarget || addToCartTriggerRef.current;

    if (!user) {
      setAuthDialogReason("add shirts to your bespoke shopping bag");
      setShowAuthDialog(true);
      return;
    }

    if (user.role !== "customer") {
      setNotice({
        type: "error",
        message: "Please login with a customer account to shop.",
      });
      return;
    }

    if (product.sizes?.length > 0 && !selectedSize) {
      setNotice({
        type: "error",
        message: "Please select an age or collar size before proceeding.",
      });
      return;
    }

    if (product.stock <= 0) {
      setNotice({
        type: "error",
        message: "This shirt is currently out of stock.",
      });
      return;
    }

    try {
      setAddingToCart(true);

      await api.post("cart/", {
        product_id: product.id,
        quantity: 1,
        selected_size: selectedSize,
      });

      await updateShoppingBagCount();

      // Trigger the Cart Success modal with focus trap
      setShowCartSuccessModal(true);
    } catch (err) {
      const data = err.response?.data;

      const message =
        data?.quantity?.[0] ||
        data?.selected_size?.[0] ||
        data?.detail ||
        "Unable to add this shirt. Please try again.";

      setNotice({
        type: "error",
        message:
          typeof message === "string"
            ? message
            : "Unable to add this shirt. Please try again.",
      });
    } finally {
      setAddingToCart(false);
    }
  };

  const openSizeGuide = (e) => {
    lastActiveTriggerRef.current = e?.currentTarget || sizeGuideTriggerRef.current;
    setShowSizeGuide(true);
  };

  if (loading) {
    return (
      <main className="pdp-luxe-page">
        <div className="pdp-loading-wrap" role="status" aria-live="polite">
          <div className="pdp-gold-spinner" />
          <p>Unveiling tailored shirt details...</p>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="pdp-luxe-page">
        <div className="pdp-not-found-card" role="alert">
          <div className="not-found-crest">
            <Package size={34} />
          </div>
          <span className="pdp-eyebrow">ÉLAN BOYS ATELIER</span>
          <h1>Piece Unavailable</h1>
          <p>{error || "This bespoke item is currently not in our catalog."}</p>

          <Link to="/shop" className="btn-pdp-gold">
            <ArrowLeft size={16} />
            <span>Return to Collection</span>
          </Link>
        </div>
      </main>
    );
  }

  const images = product.images || [];
  const sizes = product.sizes || [];

  const displayPrice = Number(product.discount_price || product.price);
  const originalPrice = Number(product.price);

  const hasDiscount =
    product.discount_price !== null &&
    product.discount_price !== undefined &&
    Number(product.discount_price) < originalPrice;

  const discountPercentage = hasDiscount
    ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100)
    : 0;

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);

  return (
    <main className="pdp-luxe-page">
      {/* Luxury Breadcrumb */}
      <nav className="pdp-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={13} className="crumb-sep" />
        <Link to="/shop">Boys Collection</Link>
        <ChevronRight size={13} className="crumb-sep" />
        <span className="crumb-current" aria-current="page">{product.name}</span>
      </nav>

      {/* Main Presentation Section */}
      <section className="pdp-hero-grid">
        {/* Gallery Panel */}
        <div className="pdp-gallery-panel">
          <div className="pdp-main-frame">
            {selectedImage ? (
              <img
                src={selectedImage.image}
                alt={`${product.name} primary angle`}
                className="pdp-hero-image"
              />
            ) : (
              <div className="pdp-image-fallback">
                <Shirt size={50} strokeWidth={1.4} />
                <span>Atelier image unavailable</span>
              </div>
            )}

            <div className="pdp-floating-badges">
              {product.is_new_arrival && (
                <span className="badge-pill new-arrival">
                  <Sparkles size={11} /> NEW DROP
                </span>
              )}
              {hasDiscount && (
                <span className="badge-pill sale-pill">
                  {discountPercentage}% OFF
                </span>
              )}
            </div>

            <button
              ref={wishlistTriggerRef}
              type="button"
              className={`pdp-wishlist-float-btn ${wishlistItemId ? "is-active" : ""}`}
              onClick={handleWishlistToggle}
              disabled={updatingWishlist}
              aria-label={wishlistItemId ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
              title={wishlistItemId ? "Saved in Wishlist" : "Save to Wishlist"}
            >
              <Heart
                size={21}
                strokeWidth={2}
                fill={wishlistItemId ? "currentColor" : "none"}
              />
            </button>
          </div>

          {images.length > 1 && (
            <div className="pdp-thumbs-strip" role="group" aria-label="Product thumbnails">
              {images.map((image, idx) => {
                const isActive = selectedImage?.id === image.id;
                return (
                  <button
                    type="button"
                    key={image.id}
                    onClick={() => setSelectedImage(image)}
                    className={`thumb-button ${isActive ? "active-thumb" : ""}`}
                    aria-label={`View photo ${idx + 1} of ${product.name}`}
                    aria-pressed={isActive}
                  >
                    <img src={image.image} alt="" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Specifications & Controls */}
        <div className="pdp-info-panel">
          <div className="pdp-collection-tag">
            <span className="gold-sparkle-dot" aria-hidden="true">★</span>
            <span>
              {product.category_name || "ÉLAN ATELIER"}
              {product.subcategory_name ? ` · ${product.subcategory_name}` : " · BOYS SHIRTS"}
            </span>
          </div>

          <h1 className="pdp-title">{product.name}</h1>

          <div className="pdp-meta-row">
            <span className="pdp-sku">CODE: {product.sku || "ELN-SHIRT-01"}</span>
            <span className="meta-sep" aria-hidden="true">•</span>
            <span className="pdp-craft-label">Reinforced Tailored Fit</span>
          </div>

          {/* Pricing Block */}
          <div className="pdp-price-deck" aria-label="Pricing">
            <strong className="pdp-main-price">{formatPrice(displayPrice)}</strong>
            {hasDiscount && (
              <>
                <del className="pdp-strikethrough">{formatPrice(originalPrice)}</del>
                <span className="pdp-savings-badge">SAVE {discountPercentage}%</span>
              </>
            )}
          </div>

          {/* Stock Indicator */}
          <div className="pdp-stock-banner" role="status">
            {product.stock > 0 ? (
              <div className="stock-chip in-stock">
                <span className="pulsing-green-dot" aria-hidden="true" />
                <span>
                  {product.stock <= 5
                    ? `Limited Run: Only ${product.stock} tailored shirts left`
                    : "In Stock · Ready for Immediate Atelier Dispatch"}
                </span>
              </div>
            ) : (
              <div className="stock-chip out-stock">
                <span className="red-dot" aria-hidden="true" />
                <span>Currently Reserved / Out of Stock</span>
              </div>
            )}
          </div>

          <div className="pdp-gold-hairline" />

          {/* Description */}
          <div className="pdp-description-box">
            <h3>ATELIER DESIGN & FABRIC NOTES</h3>
            <p>{product.description || "Expertly tailored from breathable premium cotton, featuring reinforced collars, durable button stitching, and an elegant cut designed for boys' celebrations, events, and everyday refinement."}</p>
          </div>

          {/* Size Picker + Size Guide Trigger */}
          {sizes.length > 0 && (
            <div className="pdp-size-selector-block" role="group" aria-labelledby="size-heading">
              <div className="size-header-line">
                <div className="size-header-left">
                  <h3 id="size-heading">SELECT SHIRT SIZE</h3>
                  <span className="current-picked-size" aria-live="polite">
                    {selectedSize ? `Age/Collar: ${selectedSize}` : "Select a size"}
                  </span>
                </div>

                <button
                  ref={sizeGuideTriggerRef}
                  type="button"
                  className="btn-open-size-guide"
                  onClick={openSizeGuide}
                  aria-haspopup="dialog"
                  aria-expanded={showSizeGuide}
                >
                  <Ruler size={15} />
                  <span>Size & Age Guide</span>
                </button>
              </div>

              <div className="size-chips-grid">
                {sizes.map((size) => {
                  const isSelected = selectedSize === size;
                  return (
                    <button
                      type="button"
                      key={size}
                      onClick={() => {
                        setSelectedSize(size);
                        setNotice({ type: "", message: "" });
                      }}
                      className={`size-chip-btn ${isSelected ? "selected-chip" : ""}`}
                      aria-pressed={isSelected}
                    >
                      <span className="chip-text">{size}</span>
                      {isSelected && <Check size={12} className="check-mark" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Attributes Grid */}
          <div className="pdp-attributes-grid" aria-label="Product attributes">
            {product.fabric && (
              <div className="attribute-pill">
                <span className="attr-label">FABRIC</span>
                <strong className="attr-value">{product.fabric}</strong>
              </div>
            )}
            {product.color && (
              <div className="attribute-pill">
                <span className="attr-label">COLOUR</span>
                <strong className="attr-value">{product.color}</strong>
              </div>
            )}
            {product.occasion && (
              <div className="attribute-pill">
                <span className="attr-label">STYLE & OCCASION</span>
                <strong className="attr-value">{product.occasion}</strong>
              </div>
            )}
          </div>

          {/* Inline Alert / Notice */}
          {notice.message && (
            <div className={`pdp-status-toast ${notice.type}`} role="alert">
              {notice.type === "success" ? (
                <CheckCircle2 size={17} className="status-icon" />
              ) : (
                <AlertCircle size={17} className="status-icon" />
              )}
              <span>{notice.message}</span>
              {notice.type === "error" && !user && (
                <Link to="/login" className="toast-signin-link">
                  Sign In
                </Link>
              )}
            </div>
          )}

          {/* Main Action Buttons */}
          <div className="pdp-actions-row">
            <button
              ref={addToCartTriggerRef}
              type="button"
              className="btn-pdp-add-cart"
              onClick={handleAddToCart}
              disabled={addingToCart || product.stock <= 0}
              aria-haspopup="dialog"
            >
              <ShoppingBag size={18} />
              <span>
                {addingToCart
                  ? "ADDING TO BAG..."
                  : product.stock <= 0
                  ? "CURRENTLY OUT OF STOCK"
                  : "ADD TO SHOPPING BAG"}
              </span>
            </button>

            <button
              type="button"
              className={`btn-pdp-wishlist ${wishlistItemId ? "is-wishlisted" : ""}`}
              onClick={handleWishlistToggle}
              disabled={updatingWishlist}
            >
              <Heart
                size={18}
                fill={wishlistItemId ? "currentColor" : "none"}
              />
              <span>
                {updatingWishlist
                  ? "UPDATING..."
                  : wishlistItemId
                  ? "SAVED IN WISHLIST"
                  : "ADD TO WISHLIST"}
              </span>
            </button>
          </div>

          {/* Guarantees Deck */}
          <div className="pdp-guarantees-deck">
            <div className="guarantee-cell">
              <Truck size={18} className="gold-icon" />
              <div>
                <strong>Express Delivery</strong>
                <span>Direct dispatch from boutique</span>
              </div>
            </div>

            <div className="guarantee-cell">
              <ShieldCheck size={18} className="gold-icon" />
              <div>
                <strong>Gentle Fabric Guarantee</strong>
                <span>100% skin-safe & breathable</span>
              </div>
            </div>

            <div className="guarantee-cell">
              <Package size={18} className="gold-icon" />
              <div>
                <strong>Complimentary Exchanges</strong>
                <span>7-day easy size swap</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Atelier Manifesto */}
      <section className="pdp-craft-manifesto">
        <div className="manifesto-card">
          <div className="manifesto-gold-crest">
            <Shirt size={28} />
          </div>
          <span className="pdp-eyebrow">THE ÉLAN ATELIER PROMISE</span>
          <h2>Tailored for Young Gentlemen</h2>
          <p>
            Every boy’s shirt is structured with crisp collars that retain their shape through washes, breathable lightweight weave for active play, and reinforced dual-stitched mother-of-pearl style buttons.
          </p>
        </div>
      </section>

      {/* Product Reviews */}
      <ProductReviews productId={product.id} />

      {/* ======================================================== */}
      {/* 1. SIZE GUIDE DIALOG MODAL (ACCESSIBLE + TRAPPED FOCUS)  */}
      {/* ======================================================== */}
      {showSizeGuide && (
        <div
          className="pdp-dialog-backdrop"
          onClick={() => setShowSizeGuide(false)}
        >
          <div
            ref={sizeGuideRef}
            className="pdp-dialog-modal size-guide-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-guide-title"
            aria-describedby="size-guide-desc"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dialog-header-dark">
              <div>
                <span className="dialog-kicker">ÉLAN BESPOKE FIT</span>
                <h2 id="size-guide-title">Boys Shirt Sizing & Fit Guide</h2>
              </div>
              <button
                type="button"
                className="dialog-close-btn"
                onClick={() => setShowSizeGuide(false)}
                aria-label="Close size guide dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="dialog-body-scroll">
              <p id="size-guide-desc" className="size-guide-intro">
                All measurements are in inches. Our shirts are tailored with extra ease around the chest and armholes to allow active movement.
              </p>

              <div className="size-table-wrapper">
                <table className="luxe-size-table">
                  <caption className="visually-hidden">Boys shirt measurements across age groups</caption>
                  <thead>
                    <tr>
                      <th scope="col">Age / Size</th>
                      <th scope="col">Chest (in)</th>
                      <th scope="col">Collar (in)</th>
                      <th scope="col">Shirt Length (in)</th>
                      <th scope="col">Height (cm)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>2 - 3 Y</strong></td>
                      <td>23"</td>
                      <td>11.0"</td>
                      <td>16.5"</td>
                      <td>92 - 98 cm</td>
                    </tr>
                    <tr>
                      <td><strong>4 - 5 Y</strong></td>
                      <td>25"</td>
                      <td>11.5"</td>
                      <td>18.0"</td>
                      <td>104 - 110 cm</td>
                    </tr>
                    <tr>
                      <td><strong>6 - 7 Y</strong></td>
                      <td>27"</td>
                      <td>12.0"</td>
                      <td>19.5"</td>
                      <td>116 - 122 cm</td>
                    </tr>
                    <tr>
                      <td><strong>8 - 9 Y</strong></td>
                      <td>29"</td>
                      <td>12.5"</td>
                      <td>21.0"</td>
                      <td>128 - 134 cm</td>
                    </tr>
                    <tr>
                      <td><strong>10 - 12 Y</strong></td>
                      <td>31.5"</td>
                      <td>13.0"</td>
                      <td>23.0"</td>
                      <td>140 - 152 cm</td>
                    </tr>
                    <tr>
                      <td><strong>13 - 14 Y</strong></td>
                      <td>33.5"</td>
                      <td>13.5"</td>
                      <td>25.0"</td>
                      <td>158 - 164 cm</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="size-tips-box">
                <Info size={18} className="gold-icon" />
                <div>
                  <strong>Parent Fitting Tip:</strong>
                  <span>If your boy is in between sizes or broader at the shoulders, we recommend ordering one size up for room to grow.</span>
                </div>
              </div>

              <div className="dialog-footer-actions">
                <button
                  type="button"
                  className="btn-pdp-dialog-close"
                  onClick={() => setShowSizeGuide(false)}
                >
                  Got It, Choose Size
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. ADDED TO BAG SUCCESS MODAL (ACCESSIBLE + TRAPPED)     */}
      {/* ======================================================== */}
      {showCartSuccessModal && (
        <div
          className="pdp-dialog-backdrop"
          onClick={() => setShowCartSuccessModal(false)}
        >
          <div
            ref={cartSuccessRef}
            className="pdp-dialog-modal success-cart-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-success-title"
            aria-describedby="cart-success-desc"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="success-crest-wrap" aria-hidden="true">
              <CheckCircle2 size={36} />
            </div>

            <span className="dialog-kicker">WARDROBE RESERVATION</span>
            <h2 id="cart-success-title">Added to Your Shopping Bag</h2>
            <p id="cart-success-desc" className="visually-hidden">
              {product.name} size {selectedSize} has been placed in your shopping bag.
            </p>

            <div className="cart-preview-tile">
              <div className="cart-preview-thumb">
                {selectedImage ? (
                  <img src={selectedImage.image} alt="" />
                ) : (
                  <Shirt size={24} />
                )}
              </div>
              <div className="cart-preview-details">
                <strong>{product.name}</strong>
                {selectedSize && <span className="preview-size">Size: {selectedSize}</span>}
                <span className="preview-price">{formatPrice(displayPrice)}</span>
              </div>
            </div>

            <div className="cart-dialog-actions">
              <button
                type="button"
                className="btn-dialog-continue"
                onClick={() => setShowCartSuccessModal(false)}
              >
                Continue Shopping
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

      {/* ======================================================== */}
      {/* 3. AUTHENTICATION PROMPT MODAL (ACCESSIBLE + TRAPPED)    */}
      {/* ======================================================== */}
      {showAuthDialog && (
        <div
          className="pdp-dialog-backdrop"
          onClick={() => setShowAuthDialog(false)}
        >
          <div
            ref={authDialogRef}
            className="pdp-dialog-modal auth-prompt-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="auth-dialog-title"
            aria-describedby="auth-dialog-desc"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="dialog-close-btn invert"
              onClick={() => setShowAuthDialog(false)}
              aria-label="Close sign in dialog"
            >
              <X size={18} />
            </button>

            <div className="auth-crest" aria-hidden="true">
              <Sparkles size={28} />
            </div>

            <span className="dialog-kicker">MEMBER ACCESS</span>
            <h2 id="auth-dialog-title">Sign In to Continue</h2>
            <p id="auth-dialog-desc" className="auth-dialog-desc">
              Please sign in with your customer account to {authDialogReason}.
            </p>

            <div className="auth-dialog-actions">
              <button
                type="button"
                className="btn-dialog-continue"
                onClick={() => setShowAuthDialog(false)}
              >
                Cancel
              </button>

              <Link to="/login" className="btn-dialog-checkout">
                <span>Sign In / Register</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
