import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  ShieldCheck,
  Sparkles,
  Shirt,
  AlertCircle,
  X,
  Lock,
} from "lucide-react";

import api from "../../services/api";
import "./Cart.css";

export default function Cart() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");

  // Dialog state for confirming item removal
  const [itemToRemove, setItemToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);

  // Lock body scroll when the removal dialog modal is open
  useEffect(() => {
    document.body.style.overflow = itemToRemove ? "hidden" : "unset";

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !removing) {
        setItemToRemove(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [itemToRemove, removing]);

  // Update navbar count using the latest cart items
  const syncNavbarCartCount = (cartItems) => {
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
  };

  const fetchCart = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("cart/");
      const data = response.data;
      const cartItems = Array.isArray(data) ? data : data.results || [];

      setItems(cartItems);
      syncNavbarCartCount(cartItems);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load your boys shirt shopping bag."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const updateQuantity = async (item, quantity) => {
    if (quantity < 1) return;

    if (quantity > item.product.stock) {
      setError(`Only ${item.product.stock} units are available in this boys shirt.`);
      return;
    }

    try {
      setUpdatingId(item.id);
      setError("");

      const response = await api.patch(`cart/${item.id}/`, {
        quantity,
      });

      setItems((current) => {
        const updatedItems = current.map((cartItem) =>
          cartItem.id === item.id ? response.data : cartItem
        );
        syncNavbarCartCount(updatedItems);
        return updatedItems;
      });
    } catch (err) {
      setError(
        err.response?.data?.quantity?.[0] ||
          "Unable to update quantity."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmRemoveItem = async () => {
    if (!itemToRemove || removing) return;

    try {
      setRemoving(true);
      setError("");

      await api.delete(`cart/${itemToRemove.id}/`);

      setItems((current) => {
        const updatedItems = current.filter(
          (item) => item.id !== itemToRemove.id
        );
        syncNavbarCartCount(updatedItems);
        return updatedItems;
      });

      setItemToRemove(null);
    } catch {
      setError("Unable to remove this shirt. Please try again.");
    } finally {
      setRemoving(false);
    }
  };

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(price || 0));

  const subtotal = items.reduce(
    (total, item) => total + Number(item.line_total || 0),
    0
  );

  const totalQuantity = items.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  if (loading) {
    return (
      <div className="cart-luxe-loading">
        <div className="cart-luxe-spinner" />
        <p>Curating your boys' shirt selection...</p>
      </div>
    );
  }

  return (
    <main className="cart-luxe-page">
      {/* Page Header */}
      <div className="cart-luxe-header">
        <div className="cart-luxe-pill">
          <Sparkles size={13} />
          <span>ÉLAN ATELIER SELECTION</span>
        </div>
        <h1>Your Shopping Bag</h1>
        <p>
          Refine your tailored boys' shirts, overshirts, and luxury basics before proceeding to checkout.
        </p>
      </div>

      {error && (
        <div className="cart-luxe-toast error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss error">
            <X size={15} />
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <section className="cart-luxe-empty">
          <div className="empty-crest-wrap">
            <Shirt size={46} strokeWidth={1.4} />
          </div>
          <span className="empty-subtext">BAG CURRENTLY EMPTY</span>
          <h2>Your Selection Awaits</h2>
          <p>
            Explore our handcrafted boys' linen shirts, crisp oxfords, and streetwear button-downs.
          </p>
          <Link to="/shop" className="btn-gold-shop">
            EXPLORE SHIRT COLLECTION
          </Link>
        </section>
      ) : (
        <section className="cart-luxe-layout">
          {/* Main Items Column */}
          <div className="cart-items-column">
            <div className="items-bar-heading">
              <h2>Selected Shirts</h2>
              <span className="items-badge">
                {totalQuantity} {totalQuantity === 1 ? "Piece" : "Pieces"}
              </span>
            </div>

            <div className="cart-items-stack">
              {items.map((item) => {
                const product = item.product;
                const primaryImage =
                  product.images?.find((image) => image.is_primary) ||
                  product.images?.[0];

                return (
                  <article className="cart-item-card" key={item.id}>
                    {/* Shirt Thumbnail */}
                    <Link
                      to={`/product/${product.slug}`}
                      className="cart-thumb-box"
                      title={product.name}
                    >
                      {primaryImage ? (
                        <img
                          src={primaryImage.image}
                          alt={product.name}
                          loading="lazy"
                        />
                      ) : (
                        <div className="placeholder-shirt-thumb">
                          <Shirt size={30} />
                        </div>
                      )}
                    </Link>

                    {/* Information */}
                    <div className="cart-info-block">
                      <div className="cart-category-tag">
                        {product.category_name || "BOYS LUXURY SHIRTS"}
                      </div>

                      <Link
                        to={`/product/${product.slug}`}
                        className="cart-shirt-title"
                      >
                        {product.name}
                      </Link>

                      {item.selected_size && (
                        <div className="cart-size-pill">
                          <span>Size:</span>
                          <strong>{item.selected_size}</strong>
                        </div>
                      )}

                      <div className="cart-unit-price">
                        {formatPrice(item.unit_price)}
                      </div>

                      {/* Quantity Controls & Remove Action */}
                      <div className="cart-controls-row">
                        <div className="cart-stepper">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item, item.quantity - 1)
                            }
                            disabled={
                              item.quantity <= 1 || updatingId === item.id
                            }
                            aria-label="Decrease quantity"
                            className="stepper-btn"
                          >
                            <Minus size={13} />
                          </button>

                          <span className="stepper-num">
                            {updatingId === item.id ? "…" : item.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item, item.quantity + 1)
                            }
                            disabled={
                              item.quantity >= product.stock ||
                              updatingId === item.id
                            }
                            aria-label="Increase quantity"
                            className="stepper-btn"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="cart-delete-btn"
                          onClick={() => setItemToRemove(item)}
                          disabled={updatingId === item.id}
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>

                    {/* Line Total */}
                    <div className="cart-line-total-box">
                      <span className="line-total-label">Subtotal</span>
                      <strong className="cart-line-total">
                        {formatPrice(item.line_total)}
                      </strong>
                    </div>
                  </article>
                );
              })}
            </div>

            <Link to="/shop" className="cart-back-shopping">
              <ArrowLeft size={16} />
              <span>CONTINUE SHOPPING SHIRTS</span>
            </Link>
          </div>

          {/* Sticky Luxury Order Summary Sidebar */}
          <aside className="cart-summary-card">
            <div className="summary-header">
              <span className="summary-kicker">ÉLAN ATELIER</span>
              <h2>Order Summary</h2>
            </div>

            <div className="summary-table">
              <div className="summary-line">
                <span>Items Subtotal ({totalQuantity})</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>

              <div className="summary-line">
                <span>Shipping & Tailoring</span>
                <span className="free-shipping-tag">Complimentary</span>
              </div>

              <div className="summary-line">
                <span>Taxes & Duties</span>
                <span className="muted-tag">Calculated at checkout</span>
              </div>

              <div className="summary-gold-divider" />

              <div className="summary-total-line">
                <span>Estimated Total</span>
                <strong className="total-gold-price">
                  {formatPrice(subtotal)}
                </strong>
              </div>
            </div>

            <p className="summary-guarantee-note">
              Orders are packaged in signature ÉLAN gift boxes with premium tissue lining.
            </p>

            <Link to="/checkout" className="btn-gold-checkout">
              <Lock size={16} />
              <span>PROCEED TO CHECKOUT</span>
            </Link>

            <div className="cart-security-badge">
              <ShieldCheck size={18} className="shield-icon" />
              <div>
                <strong>Encrypted & Verified Checkout</strong>
                <span>Guaranteed fit & 14-day hassle-free returns</span>
              </div>
            </div>
          </aside>
        </section>
      )}

      {/* ======================================================== */}
      {/* REMOVE SHIRT CONFIRMATION DIALOG MESSAGE BOX MODAL       */}
      {/* ======================================================== */}
      {itemToRemove && (
        <div
          className="cart-dialog-backdrop"
          onClick={() => !removing && setItemToRemove(null)}
        >
          <div
            className="cart-dialog-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="remove-shirt-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dialog-crest-circle">
              <Trash2 size={26} />
            </div>

            <h3 id="remove-shirt-title">Remove From Bag?</h3>
            <p className="dialog-shirt-name">
              Are you sure you want to remove <strong>{itemToRemove.product.name}</strong>
              {itemToRemove.selected_size ? ` (Size: ${itemToRemove.selected_size})` : ""} from your shopping bag?
            </p>

            <div className="dialog-actions-cluster">
              <button
                type="button"
                className="btn-dialog-cancel"
                onClick={() => setItemToRemove(null)}
                disabled={removing}
              >
                Keep in Bag
              </button>

              <button
                type="button"
                className="btn-dialog-remove"
                onClick={confirmRemoveItem}
                disabled={removing}
              >
                {removing ? "Removing..." : "Yes, Remove Shirt"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
