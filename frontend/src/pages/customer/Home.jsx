import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  ShoppingBag,
  Star,
  Sparkles,
  Menu,
  Check,
} from "lucide-react";
import useHomeData from "./useHomeData";
import "./Home.css";

const money = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return `₹${number.toLocaleString("en-IN")}`;
};

function Reveal({ children, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (!("IntersectionObserver" in window)) {
      element.classList.add("is-visible");
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.classList.add("is-visible");
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`elan-reveal ${className}`}>
      {children}
    </div>
  );
}

function ProductImage({ src, alt, className = "" }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div className={`elan-image-fallback ${className}`} aria-label={alt}>
        <span>ÉLAN</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || ""}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

function SectionHeading({ eyebrow, title, subtitle, light = false, link }) {
  return (
    <div className={`elan-section-heading ${light ? "is-light" : ""}`}>
      <div>
        {eyebrow && <span className="elan-eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>

      {link && (
        <Link to={link} className="elan-text-link">
          Explore all <ArrowUpRight size={17} />
        </Link>
      )}
    </div>
  );
}

function useRail() {
  const ref = useRef(null);
  const [left, setLeft] = useState(false);
  const [right, setRight] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      setLeft(element.scrollLeft > 8);
      setRight(
        element.scrollLeft + element.clientWidth <
          element.scrollWidth - 8
      );
    };

    update();
    element.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    return () => {
      element.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const move = (direction) => {
    const element = ref.current;
    if (!element) return;

    element.scrollBy({
      left: direction * Math.max(element.clientWidth * 0.8, 280),
      behavior: "smooth",
    });
  };

  return { ref, left, right, move };
}

function RailControls({ rail }) {
  return (
    <div className="elan-rail-controls">
      <button
        type="button"
        onClick={() => rail.move(-1)}
        disabled={!rail.left}
        aria-label="Previous items"
      >
        <ChevronLeft size={19} />
      </button>
      <button
        type="button"
        onClick={() => rail.move(1)}
        disabled={!rail.right}
        aria-label="Next items"
      >
        <ChevronRight size={19} />
      </button>
    </div>
  );
}

function ProductCard({ product, tag, onCart, onWish }) {
  const [wishActive, setWishActive] = useState(false);
  const [adding, setAdding] = useState(false);

  const price = money(product.price);
  const salePrice = money(product.salePrice);
  const hasSale =
    salePrice &&
    Number(product.salePrice) > 0 &&
    Number(product.salePrice) < Number(product.price);

  const productUrl = product.link || `/product/${product.slug || product.id}`;

  const handleWishlist = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    try {
      await onWish?.(product);
      setWishActive((value) => !value);
    } catch {
      // The hook already dispatches the error notification.
    }
  };

  const handleCart = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (adding) return;

    setAdding(true);
    try {
      await onCart?.(product);
    } catch {
      // The hook already dispatches the error notification.
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="elan-product-card">
      <div className="elan-product-media">
        <Link to={productUrl} className="elan-product-image-link">
          <ProductImage
            src={product.image}
            alt={product.name}
            className="elan-product-image"
          />
        </Link>

        {tag && <span className="elan-product-tag">{tag}</span>}

        {hasSale && (
          <span className="elan-sale-tag">
            {Math.round(
              (1 - Number(product.salePrice) / Number(product.price)) * 100
            )}
            % OFF
          </span>
        )}

        <button
          type="button"
          className={`elan-wishlist ${wishActive ? "active" : ""}`}
          onClick={handleWishlist}
          aria-label={`Add ${product.name} to wishlist`}
        >
          <Heart
            size={18}
            fill={wishActive ? "currentColor" : "none"}
          />
        </button>

        <button
          type="button"
          className="elan-add-bag"
          onClick={handleCart}
          disabled={adding}
        >
          <ShoppingBag size={16} />
          {adding ? "Adding..." : "Add to bag"}
        </button>
      </div>

      <div className="elan-product-info">
        <Link to={productUrl}>
          <h3>{product.name}</h3>
        </Link>

        {(hasSale || price) && (
          <div className="elan-product-prices">
            {hasSale && <strong>{salePrice}</strong>}
            {price && (
              <span className={hasSale ? "old-price" : ""}>
                {price}
              </span>
            )}
          </div>
        )}

        {Array.isArray(product.sizes) && product.sizes.length > 0 && (
          <p className="elan-product-sizes">
            {product.sizes.join(" · ")}
          </p>
        )}
      </div>
    </article>
  );
}

function ProductRail({
  title,
  eyebrow,
  subtitle,
  products,
  tag,
  onCart,
  onWish,
  id,
  dark = false,
}) {
  const rail = useRail();

  if (!products?.length) return null;

  return (
    <section
      className={`elan-section ${dark ? "elan-section-dark" : "elan-section-light"}`}
      id={id}
    >
      <div className="elan-container">
        <div className="elan-heading-row">
          <SectionHeading
            eyebrow={eyebrow}
            title={title}
            subtitle={subtitle}
            light={!dark}
            link="/shop"
          />
          <RailControls rail={rail} />
        </div>

        <div className="elan-product-rail" ref={rail.ref}>
          {products.map((product) => (
            <div className="elan-product-slide" key={product.id}>
              <ProductCard
                product={product}
                tag={tag}
                onCart={onCart}
                onWish={onWish}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HeroCarousel({ products }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef(null);

  const slides = useMemo(() => {
    return products
      .filter((product) => product?.id && product?.name && product?.image)
      .slice(0, 3);
  }, [products]);

  useEffect(() => {
    setActive(0);
  }, [slides.length]);

  useEffect(() => {
    if (paused || slides.length < 2) return undefined;

    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % slides.length);
    }, 5500);

    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const go = (direction) => {
    setActive((current) =>
      (current + direction + slides.length) % slides.length
    );
  };

  if (!slides.length) {
    return (
      <section className="elan-hero elan-hero-empty">
        <div className="elan-hero-empty-content">
          <span className="elan-eyebrow">ÉLAN · THE MODERN GENTLEMAN</span>
          <h1>
            THE ART OF
            <br />
            <em>MODERN ELEGANCE</em>
          </h1>
          <p>Discover the collection.</p>
          <Link to="/shop" className="elan-gold-button">
            Explore the shop <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    );
  }

  const current = slides[active];

  return (
    <section
      className="elan-hero"
      aria-label="Featured ÉLAN products"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(event) => {
        touchStart.current = event.touches[0].clientX;
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const delta = event.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(delta) > 45) go(delta < 0 ? 1 : -1);
        touchStart.current = null;
      }}
    >
      <div className="elan-hero-bg-glow" />

      <div className="elan-hero-stage">
        {slides.map((product, index) => {
          const offset =
            index === active
              ? "active"
              : index === (active + 1) % slides.length
              ? "next"
              : index === (active - 1 + slides.length) % slides.length
              ? "previous"
              : "hidden";

          return (
            <Link
              to={product.link || `/product/${product.slug || product.id}`}
              key={product.id}
              className={`elan-hero-product elan-hero-product-${offset}`}
              aria-hidden={offset !== "active"}
              tabIndex={offset === "active" ? 0 : -1}
            >
              <ProductImage
                src={product.image}
                alt={product.name}
                className="elan-hero-product-image"
              />
            </Link>
          );
        })}
      </div>

      <div className="elan-hero-shade" />

      <div className="elan-container elan-hero-content">
        <div className="elan-hero-copy" key={current.id}>
          <span className="elan-eyebrow">
            ÉLAN · THE MODERN GENTLEMAN
          </span>

          <div className="elan-hero-line" />

          <p className="elan-hero-kicker">
            A NEW PERSPECTIVE ON STYLE
          </p>

          <h1>
            THE ART OF
            <br />
            <em>MODERN ELEGANCE</em>
          </h1>

          <p className="elan-hero-description">
            Discover considered design, distinctive details and
            contemporary essentials from the ÉLAN collection.
          </p>

          <div className="elan-hero-featured">
            <span>IN THE SPOTLIGHT</span>
            <strong>{current.name}</strong>
            {money(current.salePrice || current.price) && (
              <b>{money(current.salePrice || current.price)}</b>
            )}
          </div>

          <div className="elan-hero-actions">
            <Link
              to={current.link || `/product/${current.slug || current.id}`}
              className="elan-gold-button"
            >
              Discover this piece <ArrowRight size={17} />
            </Link>

            <Link to="/shop" className="elan-outline-button">
              Explore all collections
            </Link>
          </div>
        </div>
      </div>

      <div className="elan-hero-bottom">
        <div className="elan-hero-counter">
          <strong>0{active + 1}</strong>
          <span />
          <small>0{slides.length}</small>
        </div>

        <div className="elan-hero-dots">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              className={active === index ? "active" : ""}
              onClick={() => setActive(index)}
              aria-label={`Show slide ${index + 1}`}
            />
          ))}
        </div>

        <div className="elan-hero-arrows">
          <button type="button" onClick={() => go(-1)} aria-label="Previous slide">
            <ChevronLeft size={21} />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Next slide">
            <ChevronRight size={21} />
          </button>
        </div>
      </div>

      <div className="elan-hero-side-label">ÉLAN · EST. IN ELEGANCE</div>
    </section>
  );
}

function CollectionSection({ categories }) {
  if (!categories?.length) return null;

  return (
    <section className="elan-section elan-section-dark" id="collections">
      <div className="elan-container">
        <SectionHeading
          eyebrow="DISCOVER ÉLAN"
          title="Collections with character."
          subtitle="Explore the categories available in our store."
          link="/shop"
        />

        <div className="elan-collection-grid">
          {categories.map((category, index) => (
            <Reveal key={category.id}>
              <Link
                to={category.link || `/shop?category=${encodeURIComponent(category.slug || category.id)}`}
                className="elan-collection-card"
              >
                <div className="elan-collection-image-wrap">
                  {category.image ? (
                    <ProductImage
                      src={category.image}
                      alt={category.name}
                      className="elan-collection-image"
                    />
                  ) : (
                    <div className="elan-collection-abstract">
                      <span>É</span>
                    </div>
                  )}
                  <span className="elan-collection-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="elan-collection-arrow">
                    <ArrowUpRight size={20} />
                  </span>
                </div>
                <div className="elan-collection-info">
                  <h3>{category.name}</h3>
                  {category.description && <p>{category.description}</p>}
                  <span>Explore collection <ArrowRight size={14} /></span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function FragranceSection({ products, onCart, onWish }) {
  if (!products?.length) return null;

  return (
    <section className="elan-fragrance-section" id="fragrance">
      <div className="elan-fragrance-orb" />
      <div className="elan-container">
        <div className="elan-fragrance-intro">
          <span className="elan-eyebrow">THE FRAGRANCE EDIT</span>
          <h2>
            A presence
            <br />
            <em>that lingers.</em>
          </h2>
          <p>
            Explore fragrance products currently available in the ÉLAN store.
          </p>
          <Link to="/shop" className="elan-outline-button">
            Explore the shop <ArrowRight size={16} />
          </Link>
        </div>

        <div className="elan-fragrance-products">
          {products.slice(0, 3).map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              tag="Fragrance"
              onCart={onCart}
              onWish={onWish}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function ReviewsSection({ reviews }) {
  if (!reviews?.length) return null;

  return (
    <section className="elan-section elan-section-ivory" id="reviews">
      <div className="elan-container">
        <SectionHeading
          eyebrow="CUSTOMER EXPERIENCES"
          title="Words that matter."
          subtitle="Experiences shared by our customers."
        />

        <div className="elan-review-grid">
          {reviews.slice(0, 3).map((review) => (
            <Reveal key={review.id}>
              <article className="elan-review-card">
                <div className="elan-review-stars">
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      size={15}
                      fill={index < Number(review.rating) ? "currentColor" : "none"}
                    />
                  ))}
                </div>
                {review.title && <h3>{review.title}</h3>}
                <p>{review.text}</p>
                <div className="elan-review-author">
                  <strong>{review.name}</strong>
                  {review.isVerified && <span><Check size={12} /> Verified purchase</span>}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function NewsletterSection({ subscribe, notify }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMessage("Please enter a valid email address.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      if (typeof subscribe !== "function") {
        throw new Error("Newsletter subscription is unavailable.");
      }
      await subscribe(email);
      setMessage("Thank you. Your subscription has been received.");
      setEmail("");
      notify?.("success", "Newsletter subscription completed.");
    } catch {
      setMessage("We could not complete your subscription. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="elan-newsletter">
      <div className="elan-container elan-newsletter-inner">
        <span className="elan-eyebrow">THE ÉLAN LETTER</span>
        <h2>Stay in the know.</h2>
        <p>Receive updates about collections and new arrivals.</p>

        <form onSubmit={submit}>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Your email address"
            aria-label="Your email address"
            required
          />
          <button type="submit" disabled={busy}>
            {busy ? "Please wait..." : "Subscribe"}
            <ArrowRight size={16} />
          </button>
        </form>

        {message && <p className="elan-newsletter-message">{message}</p>}
      </div>
    </section>
  );
}

export default function Home() {
  const data = useHomeData();

  const {
    categories = [],
    featured = [],
    newArrivals = [],
    reviews = [],
    loading = false,
  } = data || {};

  const allProducts = useMemo(() => {
    const combined = [...featured, ...newArrivals];
    const unique = new Map();

    combined.forEach((product) => {
      if (
        product?.id &&
        product?.name &&
        product?.image &&
        product.isActive !== false
      ) {
        unique.set(product.id, product);
      }
    });

    return [...unique.values()];
  }, [featured, newArrivals]);

  const fragranceProducts = useMemo(() => {
    return allProducts.filter((product) => {
      const category = String(product.category || "").toLowerCase();
      const name = String(product.name || "").toLowerCase();

      return (
        category.includes("perfume") ||
        category.includes("fragrance") ||
        name.includes("perfume") ||
        name.includes("fragrance") ||
        name.includes("parfum")
      );
    });
  }, [allProducts]);

  const heroProducts = useMemo(() => {
    const candidates = [...featured, ...newArrivals];
    const unique = new Map();

    candidates.forEach((product) => {
      if (
        product?.id &&
        product?.name &&
        product?.image &&
        product.isActive !== false
      ) {
        unique.set(product.id, product);
      }
    });

    return [...unique.values()].slice(0, 3);
  }, [featured, newArrivals]);

  return (
    <main className="elan-home">
      <HeroCarousel products={heroProducts} />

      {!loading && (
        <div className="elan-trust-strip">
          <span>ÉLAN</span>
          <i />
          <p>CONTEMPORARY MENSWEAR · DISTINCTIVE FRAGRANCES</p>
          <i />
          <span>THE ART OF ELEGANCE</span>
        </div>
      )}

      <CollectionSection categories={categories} />

      <ProductRail
        id="featured"
        eyebrow="SELECTED FOR YOU"
        title="The signature selection."
        subtitle="Products marked as Featured in your store."
        products={featured.filter((p) => p.image && p.name)}
        tag="Featured"
        onCart={data?.addToCart}
        onWish={data?.toggleWishlist}
        dark
      />

      <FragranceSection
        products={fragranceProducts}
        onCart={data?.addToCart}
        onWish={data?.toggleWishlist}
      />

      <ProductRail
        id="new-arrivals"
        eyebrow="FRESH PERSPECTIVES"
        title="Just arrived."
        subtitle="The latest products marked as New Arrival in your database."
        products={newArrivals.filter((p) => p.image && p.name)}
        tag="New arrival"
        onCart={data?.addToCart}
        onWish={data?.toggleWishlist}
      />

      <section className="elan-manifesto">
        <div className="elan-manifesto-inner">
          <span className="elan-eyebrow">THE ÉLAN POINT OF VIEW</span>
          <h2>
            Less, but
            <br />
            <em>exceptional.</em>
          </h2>
          <p>
            A considered approach to modern dressing. Distinctive pieces,
            thoughtful details and a personal sense of style.
          </p>
          <Link to="/shop" className="elan-gold-button">
            Discover ÉLAN <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      <ReviewsSection reviews={reviews} />

      <NewsletterSection
        subscribe={data?.subscribe}
        notify={data?.notify}
      />

      {loading && (
        <div className="elan-loading-indicator" aria-live="polite">
          Loading ÉLAN collections...
        </div>
      )}
    </main>
  );
}