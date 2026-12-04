import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import useHomeData from "./useHomeData";
import { resolveCategoryUrl } from "../../components/CustomerNavbar";
import "./Home.css";

const money = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return `₹${num.toLocaleString("en-IN")}`;
};

/**
 * Reveal Component for scroll-triggered animations
 */
function Reveal({ children, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (!("IntersectionObserver" in window)) {
      el.classList.add("is-visible");
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("is-visible");
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`elan-reveal ${className}`}>
      {children}
    </div>
  );
}

/**
 * Product Image with graceful fallback
 */
function ProductImage({ src, alt, className = "" }) {
  const [failed, setFailed] = useState(false);
  const fallback =
    "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=900&q=80";

  return (
    <img
      src={failed || !src ? fallback : src}
      alt={alt || "ÉLAN Product"}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

/**
 * ============================================================================
 * CINEMATIC VIDEO HERO WITH 8 SYNCHRONIZED SCENES
 * ============================================================================
 */
const HERO_SCENES = [
  {
    id: "shirts",
    start: 0,
    end: 2,
    eyebrow: "01 — PREMIUM MEN'S SHIRTS",
    heading: "Tailored to Command the Room",
    subtext:
      "Sharp collars, clean cuffs and a fit that carries you from boardroom to evening.",
    buttonText: "Shop Shirts →",
    targetType: "shirts",
  },
  {
    id: "tshirts",
    start: 2,
    end: 4,
    eyebrow: "02 — PREMIUM MEN'S T-SHIRTS",
    heading: "Effortless. Elevated.",
    subtext:
      "Soft, structured tees that look refined on their own and layer beautifully.",
    buttonText: "Shop T-Shirts →",
    targetType: "tshirts",
  },
  {
    id: "jeans",
    start: 4,
    end: 5,
    eyebrow: "03 — MEN'S JEANS",
    heading: "Built for the City",
    subtext:
      "Dark, well-cut denim made to move with you from morning to midnight.",
    buttonText: "Shop Jeans →",
    targetType: "jeans",
  },
  {
    id: "trousers",
    start: 5,
    end: 7,
    eyebrow: "04 — MEN'S TROUSERS",
    heading: "Every Step, Perfectly Pressed",
    subtext:
      "Precision-cut trousers with a clean line and the comfort to wear all day.",
    buttonText: "Shop Trousers →",
    targetType: "trousers",
  },
  {
    id: "jackets",
    start: 7,
    end: 9,
    eyebrow: "05 — MEN'S JACKETS",
    heading: "The Finishing Layer",
    subtext:
      "Jackets and coats with a sharp silhouette, made to own the night.",
    buttonText: "Shop Jackets →",
    targetType: "jackets",
  },
  {
    id: "perfumes",
    start: 9,
    end: 11,
    eyebrow: "06 — LUXURY PERFUMES",
    heading: "Notes That Linger",
    subtext:
      "Rich, golden scents in bottles as refined as the men who wear them.",
    buttonText: "Shop Perfumes →",
    targetType: "perfumes",
  },
  {
    id: "fragrances",
    start: 11,
    end: 12,
    eyebrow: "07 — SIGNATURE FRAGRANCES",
    heading: "Your Scent. Your Signature.",
    subtext:
      "Find the fragrance people remember you by, the final touch to every look.",
    buttonText: "Discover Fragrances →",
    targetType: "fragrances",
  },
  {
    id: "exclusive",
    start: 12,
    end: 15,
    eyebrow: "08 — EXCLUSIVE COLLECTIONS",
    heading: "Where Style Becomes Legacy",
    subtext:
      "Limited pieces and members-only drops, designed for the man who walks in as if he owns the room.",
    buttonText: "Explore Exclusive Collections →",
    secondaryButtonText: "Visit the Store",
    targetType: "exclusive",
  },
];

function CinematicHero({ categories }) {
  const videoRef = useRef(null);
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(15);
  const [isMuted, setIsMuted] = useState(true);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);

  // Synchronize playback time directly from video element
  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const rawCurrent = video.currentTime || 0;
    const dur = video.duration || 15;
    if (dur !== videoDuration && dur > 0) {
      setVideoDuration(dur);
    }

    // Scale to nominal 15-second timeline proportionally
    const nominalTime = dur > 0 ? (rawCurrent / dur) * 15 : rawCurrent;
    setVideoTime(nominalTime);

    // Find active scene index based on nominal timeline
    const sceneIdx = HERO_SCENES.findIndex(
      (s) => nominalTime >= s.start && nominalTime < s.end
    );
    const validIdx = sceneIdx !== -1 ? sceneIdx : HERO_SCENES.length - 1;
    setActiveSceneIndex(validIdx);

    // Determine fade window (approx 0.28s fade out before end of scene, 0.28s fade in after start)
    const currScene = HERO_SCENES[validIdx];
    const timeInScene = nominalTime - currScene.start;
    const sceneLen = currScene.end - currScene.start;
    const fading = timeInScene < 0.28 || timeInScene > sceneLen - 0.28;
    setIsFading(fading);
  }, [videoDuration]);

  // Jump video to specific scene on indicator click
  const jumpToScene = (sceneIdx) => {
    const video = videoRef.current;
    if (!video) return;
    const targetScene = HERO_SCENES[sceneIdx];
    if (!targetScene) return;
    const dur = video.duration || 15;
    const targetRealTime = (targetScene.start / 15) * dur;
    video.currentTime = targetRealTime;
    setActiveSceneIndex(sceneIdx);
  };

  // Toggle audio
  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const activeScene = HERO_SCENES[activeSceneIndex] || HERO_SCENES[0];

  return (
    <section className="elan-hero" id="hero">
      {/* BACKGROUND CAMPAIGN VIDEO */}
      <div className="elan-hero__video-wrap">
        <video
  ref={videoRef}
  className="elan-hero__video"
  autoPlay
  muted
  loop
  playsInline
  preload="auto"
  onTimeUpdate={handleTimeUpdate}
  onLoadedMetadata={() => {
    const video = videoRef.current;
    if (video?.duration) {
      setVideoDuration(video.duration);
    }
  }}
  onCanPlay={() => {
    const video = videoRef.current;
    if (video?.paused) {
      video.play().catch((error) => {
        console.warn("Hero autoplay was blocked:", error);
      });
    }
  }}
>
  <source
    src="/videos/hero-campaign.mp4"
    type="video/mp4"
  />
</video>

        {/* SUBTLE DIRECTIONAL GRADIENT OVERLAY ONLY (PRESERVES VIDEO SHARPNESS) */}
        <div className="elan-hero__overlay" />
      </div>

      {/* OPTIONAL SUBTLE OPENING BRAND EMBLEM (First second) */}
      {videoTime < 1.2 && (
        <div className="elan-hero__opening-badge">
          ÉLAN: Menswear &amp; Parfumerie
        </div>
      )}

      {/* LEFT-ALIGNED CINEMATIC CONTENT STAGE */}
      <div className="elan-hero__content-container">
        <div
          className={`elan-hero__scene-card ${
            isFading ? "elan-hero__scene-card--fading" : "elan-hero__scene-card--visible"
          }`}
        >
          <span className="elan-hero__eyebrow">{activeScene.eyebrow}</span>
          <h1 className="elan-hero__heading">{activeScene.heading}</h1>
          <p className="elan-hero__subtext">{activeScene.subtext}</p>

          <div className="elan-hero__actions">
            <Link
              to={resolveCategoryUrl(activeScene.targetType, categories)}
              className="elan-btn-pill elan-btn-pill--primary"
            >
              {activeScene.buttonText}
            </Link>

            {activeScene.secondaryButtonText && (
              <Link
                to="/shop"
                className="elan-btn-pill elan-btn-pill--secondary"
              >
                {activeScene.secondaryButtonText}
              </Link>
            )}
          </div>
        </div>

        {/* OPTIONAL CLOSING BRAND TAG (During final scene) */}
        {videoTime >= 13.8 && (
          <div className="elan-hero__closing-tag">
            <span>Define your identity.</span>
            <Link to="/shop?sort=newest" className="elan-hero__closing-link">
              Shop New Arrivals &rarr;
            </Link>
          </div>
        )}
      </div>

      {/* BOTTOM SCENE STEPPER & AUDIO CONTROL */}
      <div className="elan-hero__controls">
        <div className="elan-hero__steppers">
          {HERO_SCENES.map((scene, idx) => (
            <button
              key={scene.id}
              type="button"
              className={`elan-hero__step-dot ${
                activeSceneIndex === idx ? "is-active" : ""
              }`}
              onClick={() => jumpToScene(idx)}
              aria-label={`Jump to scene ${idx + 1}: ${scene.heading}`}
              title={scene.heading}
            >
              <span className="elan-step-number">0{idx + 1}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={toggleMute}
          className="elan-hero__audio-btn"
          aria-label={isMuted ? "Unmute video sound" : "Mute video sound"}
        >
          {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      </div>

      {/* SCROLL INDICATOR */}
      <a href="#category-collection" className="elan-hero__scroll-indicator" aria-label="Scroll to collection">
        <span>EXPLORE</span>
        <div className="elan-scroll-line" />
      </a>
    </section>
  );
}

/**
 * ============================================================================
 * SECTION 1: CATEGORY COLLECTION (THE ÉLAN EDIT - 8 CATEGORIES)
 * ============================================================================
 */
const CURATED_CATEGORIES = [
  {
    type: "shirts",
    name: "Premium Men's Shirts",
    description: "Tailored Egyptian cotton collars, pristine cuffs, and sharp silhouettes.",
    image: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80",
  },
  {
    type: "tshirts",
    name: "Premium Men's T-Shirts",
    description: "Heavyweight Peruvian pima cotton crafted for elevated minimalism.",
    image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=80",
  },
  {
    type: "jeans",
    name: "Men's Jeans",
    description: "Deep indigo selvedge denim engineered with architectural precision.",
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
  },
  {
    type: "trousers",
    name: "Men's Trousers",
    description: "Clean pleated lines, tapered wool drapes, and all-day sartorial ease.",
    image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80",
  },
  {
    type: "jackets",
    name: "Men's Jackets",
    description: "Statement outerwear, structured blazers, and double-breasted overcoats.",
    image: "https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=900&q=80",
  },
  {
    type: "perfumes",
    name: "Luxury Perfumes",
    description: "Extraits de parfum composed of golden amber, smoky woods, and damask rose.",
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=80",
  },
  {
    type: "fragrances",
    name: "Signature Fragrances",
    description: "Captivating olfactory impressions tailored for evening distinction.",
    image: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=900&q=80",
  },
  {
    type: "exclusive",
    name: "Exclusive Collections",
    description: "Rare capsule drops, members-only editions, and bespoke craftsmanship.",
    image: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80",
  },
];

function CategoryCollectionSection({ categories }) {
  return (
    <section className="elan-section elan-section--categories" id="category-collection">
      <div className="elan-container">
        <Reveal>
          <div className="elan-section-header text-center">
            <span className="elan-eyebrow">THE ÉLAN EDIT</span>
            <h2 className="elan-heading">Explore the ÉLAN World</h2>
            <p className="elan-description">
              Discover carefully curated collections that bring together modern design,
              exceptional details, and effortless sophistication.
            </p>
          </div>
        </Reveal>

        <div className="elan-category-grid">
          {CURATED_CATEGORIES.map((cat, idx) => {
            const destUrl = resolveCategoryUrl(cat.type, categories);
            return (
              <Reveal key={cat.type} className={`elan-category-col elan-category-col--${idx % 4}`}>
                <Link to={destUrl} className="elan-category-card">
                  <div className="elan-category-card__image-box">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="elan-category-card__image"
                      loading="lazy"
                    />
                    <div className="elan-category-card__overlay" />
                  </div>
                  <div className="elan-category-card__body">
                    <span className="elan-category-card__num">0{idx + 1}</span>
                    <h3 className="elan-category-card__title">{cat.name}</h3>
                    <p className="elan-category-card__text">{cat.description}</p>
                    <span className="elan-category-card__cta">
                      SHOP NOW <ArrowRight size={14} />
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * ============================================================================
 * SECTION 2: NEW ARRIVALS (REAL PRODUCTS FROM API)
 * ============================================================================
 */
function NewArrivalsSection({ products = [], isWishlisted, toggleWishlist }) {
  const displayProducts = useMemo(() => {
    if (!products || products.length === 0) return [];
    const newItems = products.filter((p) => p.isNewArrival);
    return (newItems.length > 0 ? newItems : products).slice(0, 8);
  }, [products]);

  if (displayProducts.length === 0) return null;

  return (
    <section className="elan-section elan-section--arrivals" id="new-arrivals">
      <div className="elan-container">
        <Reveal>
          <div className="elan-section-header elan-section-header--split">
            <div>
              <span className="elan-eyebrow">JUST ARRIVED</span>
              <h2 className="elan-heading">New Season. New Perspective.</h2>
              <p className="elan-description">
                The latest additions to ÉLAN, selected for those who appreciate exceptional style.
              </p>
            </div>
            <Link to="/shop?sort=newest" className="elan-link-arrow">
              View All Arrivals <ArrowRight size={16} />
            </Link>
          </div>
        </Reveal>

        <div className="elan-product-grid">
          {displayProducts.map((p) => {
            const hasSaved = isWishlisted ? isWishlisted(p.id) : false;
            return (
              <Reveal key={p.id}>
                <div className="elan-product-card">
                  <div className="elan-product-card__media">
                    <Link to={`/product/${p.slug || p.id}`}>
                      <ProductImage
                        src={p.primaryImage}
                        alt={p.name}
                        className="elan-product-card__img"
                      />
                    </Link>

                    {/* Wishlist Button */}
                    <button
                      type="button"
                      className={`elan-product-card__wishlist ${
                        hasSaved ? "is-saved" : ""
                      }`}
                      onClick={() => toggleWishlist && toggleWishlist(p.id)}
                      aria-label="Save to wishlist"
                    >
                      <Heart size={16} fill={hasSaved ? "currentColor" : "none"} />
                    </button>

                    {/* Badge */}
                    {p.hasDiscount ? (
                      <span className="elan-product-badge elan-product-badge--sale">
                        -{p.discountPercent}%
                      </span>
                    ) : (
                      <span className="elan-product-badge">NEW</span>
                    )}
                  </div>

                  <div className="elan-product-card__details">
                    <span className="elan-product-card__category">
                      {p.category || "ÉLAN ATELIER"}
                    </span>
                    <h3 className="elan-product-card__name">
                      <Link to={`/product/${p.slug || p.id}`}>{p.name}</Link>
                    </h3>
                    <div className="elan-product-card__pricing">
                      <span className="elan-product-card__current-price">
                        {money(p.currentPrice || p.price)}
                      </span>
                      {p.hasDiscount && (
                        <span className="elan-product-card__original-price">
                          {money(p.price)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * ============================================================================
 * SECTION 3: MEN'S FASHION EDITORIAL
 * ============================================================================
 */
function MensFashionSection({ categories }) {
  return (
    <section className="elan-section elan-section--editorial" id="mens-fashion">
      <div className="elan-container">
        <div className="elan-editorial-split">
          <Reveal className="elan-editorial-split__media">
            <img
              src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=85"
              alt="ÉLAN Sartorial Menswear"
              className="elan-editorial-image"
              loading="lazy"
            />
            <div className="elan-editorial-badge">THE AUTUMN / WINTER LOOKBOOK</div>
          </Reveal>

          <Reveal className="elan-editorial-split__content">
            <span className="elan-eyebrow">TAILORED SARTORIAL</span>
            <h2 className="elan-heading elan-heading--large">
              Confidence in Every Detail.
            </h2>
            <p className="elan-editorial-lead">
              Thoughtfully selected menswear for the moments that define your style.
            </p>
            <p className="elan-editorial-text">
              Every seam, stitch, and structure is designed with intentional restraint.
              From fine Italian wool suiting to cashmere blends that contour seamlessly,
              ÉLAN creates pieces that exude effortless authority in every setting.
            </p>

            <div className="elan-editorial-features">
              <div className="elan-feature-item">
                <span className="elan-feature-num">01</span>
                <div>
                  <h4>Bespoke Fabrications</h4>
                  <p>Hand-selected long-staple cotton and structured wool.</p>
                </div>
              </div>
              <div className="elan-feature-item">
                <span className="elan-feature-num">02</span>
                <div>
                  <h4>Architectural Drapes</h4>
                  <p>Engineered to move naturally with distinction and ease.</p>
                </div>
              </div>
            </div>

            <Link
              to={resolveCategoryUrl("jackets", categories)}
              className="elan-btn-pill elan-btn-pill--primary"
            >
              EXPLORE MEN'S COLLECTION &rarr;
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/**
 * ============================================================================
 * SECTION 4: SHIRT COLLECTION
 * ============================================================================
 */
function ShirtCollectionSection({ categories }) {
  return (
    <section className="elan-section elan-section--shirts" id="shirts-collection">
      <div className="elan-container">
        <div className="elan-editorial-split elan-editorial-split--reversed">
          <Reveal className="elan-editorial-split__content">
            <span className="elan-eyebrow">THE SHIRT ATELIER</span>
            <h2 className="elan-heading elan-heading--large">
              A Better Standard of Style.
            </h2>
            <p className="elan-editorial-lead">
              From effortless everyday dressing to elevated occasions, discover shirts
              designed to make every detail matter.
            </p>
            <p className="elan-editorial-text">
              Crafted from 120-ply Egyptian giza cotton and crisp poplin, each shirt features
              reinforced mother-of-pearl buttons, clean collar stances, and precision cuffs
              that effortlessly transition from boardroom presentations to midnight galas.
            </p>

            <Link
              to={resolveCategoryUrl("shirts", categories)}
              className="elan-btn-pill elan-btn-pill--primary"
            >
              EXPLORE SHIRTS &rarr;
            </Link>
          </Reveal>

          <Reveal className="elan-editorial-split__media">
            <img
              src="https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1200&q=85"
              alt="ÉLAN Tailored Shirts"
              className="elan-editorial-image"
              loading="lazy"
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/**
 * ============================================================================
 * SECTION 5: LUXURY FRAGRANCE SHOWCASE
 * ============================================================================
 */
function LuxuryFragranceSection({ perfumeProducts = [], categories }) {
  const showcaseProducts = useMemo(() => {
    return perfumeProducts.slice(0, 4);
  }, [perfumeProducts]);

  return (
    <section className="elan-section elan-section--fragrance" id="fragrance-showcase">
      <div className="elan-container">
        <Reveal>
          <div className="elan-section-header text-center elan-section-header--light">
            <span className="elan-eyebrow elan-eyebrow--gold">HAUTE PARFUMERIE</span>
            <h2 className="elan-heading elan-heading--light">
              Your Presence. Your Signature.
            </h2>
            <p className="elan-description elan-description--light">
              Discover fragrances that express character, sophistication, and individuality.
            </p>
          </div>
        </Reveal>

        {showcaseProducts.length > 0 && (
          <div className="elan-fragrance-showcase-grid">
            {showcaseProducts.map((frag) => (
              <Reveal key={frag.id}>
                <div className="elan-fragrance-card">
                  <div className="elan-fragrance-card__image-box">
                    <ProductImage
                      src={frag.primaryImage}
                      alt={frag.name}
                      className="elan-fragrance-card__image"
                    />
                  </div>
                  <div className="elan-fragrance-card__details">
                    <span className="elan-fragrance-card__badge">EXTRAIT DE PARFUM</span>
                    <h3 className="elan-fragrance-card__title">
                      <Link to={`/product/${frag.slug || frag.id}`}>{frag.name}</Link>
                    </h3>
                    <span className="elan-fragrance-card__price">
                      {money(frag.currentPrice || frag.price)}
                    </span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )}

        <Reveal>
          <div className="elan-fragrance-cta-row">
            <Link
              to={resolveCategoryUrl("fragrances", categories)}
              className="elan-btn-pill elan-btn-pill--gold"
            >
              EXPLORE FRAGRANCES &rarr;
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/**
 * ============================================================================
 * SECTION 6: EXCLUSIVE COLLECTIONS
 * ============================================================================
 */
function ExclusiveCollectionsSection({ categories }) {
  return (
    <section className="elan-section elan-section--exclusive" id="exclusive-collections">
      <div className="elan-container">
        <div className="elan-exclusive-banner">
          <div className="elan-exclusive-banner__media">
            <img
              src="https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1600&q=85"
              alt="ÉLAN Exclusive Haute Collection"
              loading="lazy"
            />
            <div className="elan-exclusive-banner__overlay" />
          </div>

          <div className="elan-exclusive-banner__content">
            <Reveal>
              <span className="elan-eyebrow elan-eyebrow--gold">LIMITED ATELIER RUNS</span>
              <h2 className="elan-heading elan-heading--large elan-heading--light">
                Beyond the Ordinary.
              </h2>
              <p className="elan-exclusive-lead">
                Discover distinctive pieces for a wardrobe that never follows the crowd.
              </p>
              <p className="elan-exclusive-text">
                Every numbered piece is created in restricted quantities, utilizing archival
                fabrics, hand-finished horn buttons, and bespoke tailoring reserved exclusively
                for ÉLAN members.
              </p>
              <Link
                to={resolveCategoryUrl("exclusive", categories)}
                className="elan-btn-pill elan-btn-pill--primary"
              >
                DISCOVER THE COLLECTION &rarr;
              </Link>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * ============================================================================
 * SECTION 7: BRAND STORY
 * ============================================================================
 */
function BrandStorySection() {
  return (
    <section className="elan-section elan-section--story" id="brand-story">
      <div className="elan-container">
        <Reveal>
          <div className="elan-story-card">
            <span className="elan-eyebrow">THE ÉLAN PHILOSOPHY</span>
            <h2 className="elan-heading elan-heading--large">
              Simplicity Is the Ultimate Sophistication.
            </h2>
            <div className="elan-story-divider" />
            <p className="elan-story-quote">
              &ldquo;ÉLAN is built around a belief in considered design, enduring style,
              and the confidence to be individual. Every collection reflects a balance
              of contemporary expression and timeless character.&rdquo;
            </p>
            <span className="elan-story-signature">ÉLAN COUTURE ATELIER</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/**
 * ============================================================================
 * SECTION 8: FINAL CALL TO ACTION
 * ============================================================================
 */
function FinalCtaSection() {
  return (
    <section className="elan-section elan-section--final-cta" id="final-cta">
      <div className="elan-container">
        <Reveal>
          <div className="elan-final-cta-box text-center">
            <span className="elan-eyebrow elan-eyebrow--gold">THE SHOWROOM AWAITS</span>
            <h2 className="elan-heading elan-heading--large elan-heading--light">
              Make Every Detail Yours.
            </h2>
            <p className="elan-description elan-description--light">
              Your next signature look begins here.
            </p>
            <div className="elan-final-cta-btn-wrap">
              <Link to="/shop" className="elan-btn-pill elan-btn-pill--primary">
                SHOP ÉLAN &rarr;
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/**
 * ============================================================================
 * SECTION 9: LUXURY FOOTER
 * ============================================================================
 */
function StoreFooter({ categories }) {
  return (
    <footer className="elan-footer" role="contentinfo">
      <div className="elan-container">
        <div className="elan-footer__top">
          <div className="elan-footer__brand-col">
            <span className="elan-brand-wordmark">ÉLAN</span>
            <p className="elan-footer__tagline">
              Maison de haute couture et parfumerie. Crafting enduring menswear silhouettes
              and evocative olfactory signatures for the discerning patron.
            </p>
          </div>

          <div className="elan-footer__nav-col">
            <h4 className="elan-footer__title">COLLECTIONS</h4>
            <ul className="elan-footer__list">
              <li>
                <Link to={resolveCategoryUrl("shirts", categories)}>Men's Shirts</Link>
              </li>
              <li>
                <Link to={resolveCategoryUrl("tshirts", categories)}>Men's T-Shirts</Link>
              </li>
              <li>
                <Link to={resolveCategoryUrl("jeans", categories)}>Men's Jeans</Link>
              </li>
              <li>
                <Link to={resolveCategoryUrl("trousers", categories)}>Men's Trousers</Link>
              </li>
              <li>
                <Link to={resolveCategoryUrl("jackets", categories)}>Men's Jackets</Link>
              </li>
              <li>
                <Link to={resolveCategoryUrl("fragrances", categories)}>Haute Parfumerie</Link>
              </li>
            </ul>
          </div>

          <div className="elan-footer__nav-col">
            <h4 className="elan-footer__title">CLIENT SERVICES</h4>
            <ul className="elan-footer__list">
              <li>
                <Link to="/account">Patron Account</Link>
              </li>
              <li>
                <Link to="/orders">Order Tracking</Link>
              </li>
              <li>
                <Link to="/wishlist">Saved Wishlist</Link>
              </li>
              <li>
                <Link to="/cart">Shopping Bag</Link>
              </li>
              <li>
                <Link to="/contact">Concierge Support</Link>
              </li>
            </ul>
          </div>

          <div className="elan-footer__nav-col">
            <h4 className="elan-footer__title">LEGAL &amp; PRIVACY</h4>
            <ul className="elan-footer__list">
              <li>
                <Link to="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms">Terms of Service</Link>
              </li>
              <li>
                <Link to="/shipping">Shipping &amp; Delivery</Link>
              </li>
              <li>
                <Link to="/returns">Returns &amp; Exchanges</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="elan-footer__bottom">
          <p className="elan-footer__copy">
            &copy; {new Date().getFullYear()} ÉLAN Luxury Menswear &amp; Parfumerie. All rights reserved.
          </p>
          <div className="elan-footer__notes">
            <span>PARIS</span>
            <span>&bull;</span>
            <span>MILAN</span>
            <span>&bull;</span>
            <span>NEW YORK</span>
            <span>&bull;</span>
            <span>LONDON</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

/**
 * ============================================================================
 * MAIN HOMEPAGE COMPONENT
 * Note: CustomerNavbar is rendered in the root CustomerLayout / App.jsx.
 * Home.jsx strictly DOES NOT render CustomerNavbar to eliminate duplicate rendering.
 * ============================================================================
 */
export default function Home() {
  const {
    products,
    newArrivals,
    perfumeProducts,
    categories,
    loading,
    error,
    isWishlisted,
    toggleWishlist,
  } = useHomeData();

  return (
    <div className="elan-home-root">
      {/* 1. CINEMATIC VIDEO HERO WITH 8 SYNCHRONIZED SCENES */}
      <CinematicHero categories={categories} />

      {/* 2. SECTION 1: CATEGORY COLLECTION (THE ÉLAN EDIT - 8 CATEGORIES) */}
      <CategoryCollectionSection categories={categories} />

      {/* 3. SECTION 2: NEW ARRIVALS (REAL PRODUCTS FROM API) */}
      <NewArrivalsSection
        products={newArrivals.length > 0 ? newArrivals : products}
        isWishlisted={isWishlisted}
        toggleWishlist={toggleWishlist}
      />

      {/* 4. SECTION 3: MEN'S FASHION EDITORIAL */}
      <MensFashionSection categories={categories} />

      {/* 5. SECTION 4: SHIRT COLLECTION */}
      <ShirtCollectionSection categories={categories} />

      {/* 6. SECTION 5: LUXURY FRAGRANCE SHOWCASE */}
      <LuxuryFragranceSection
        perfumeProducts={perfumeProducts}
        categories={categories}
      />

      {/* 7. SECTION 6: EXCLUSIVE COLLECTIONS */}
      <ExclusiveCollectionsSection categories={categories} />

      {/* 8. SECTION 7: BRAND STORY */}
      <BrandStorySection />

      {/* 9. SECTION 8: FINAL CALL TO ACTION */}
      <FinalCtaSection />

      {/* 10. SECTION 9: LUXURY FOOTER */}
      <StoreFooter categories={categories} />
    </div>
  );
}
