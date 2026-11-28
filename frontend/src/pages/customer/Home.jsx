import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, Heart, ShoppingBag, Star,
  Gem, Shirt, Scissors, ShieldCheck,
} from "lucide-react";
import useHomeData from "./useHomeData";
import "./Home.css";

/* Put your own campaign photos in /public/images/home/ and set the paths here. */
const IMG = {
  hero: "https://images.unsplash.com/photo-1594938291221-94f18cbb5660?q=80&w=580&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",               // model in black tailored shirt, model on the RIGHT, space on the left
  campaign: "https://images.unsplash.com/photo-1621072156002-e2fccdc0b176?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",       // model in white/beige shirt, architectural setting
  office: "https://plus.unsplash.com/premium_photo-1723925110801-110c00d392a3?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
  everyday: "https://images.unsplash.com/photo-1618786177957-29d9b6b26d8a?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
  evening: "https://images.unsplash.com/photo-1763610452494-e4c2acc57690?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
};

/* Set `link` only to shop filters that exist in your app (e.g. "/shop?category=formal"). */
const occasions = [
  { name: "The Office Edit", text: "Premium formal shirts for professional occasions.", image: IMG.office, link: "/shop" },
  { name: "Everyday Essentials", text: "Relaxed and versatile casual shirts.", image: IMG.everyday, link: "/shop" },
  { name: "The Evening Edit", text: "Sophisticated styles for special occasions.", image: IMG.evening, link: "/shop" },
];

const benefits = [
  { Icon: Gem, title: "Quality first" },
  { Icon: Shirt, title: "Comfort always" },
  { Icon: Scissors, title: "Refined design" },
  { Icon: ShieldCheck, title: "Secure shopping" },
];

const money = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

function Img({ src, alt, ...rest }) {
  const [bad, setBad] = useState(!src);
  return bad ? <div className="hm-imgfb" role="img" aria-label={alt} /> :
    <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setBad(true)} {...rest} />;
}

function Reveal({ children, className = "", delay = 0 }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) return el.classList.add("is-in");
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add("is-in"); io.disconnect(); }
    }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`hm-reveal ${className}`} style={{ "--d": `${delay}ms` }}>{children}</div>;
}

function Head({ label, title, sub, to, cta, light }) {
  return (
    <Reveal className={`hm-head ${light ? "hm-head--light" : ""}`}>
      <div>
        {label && <span className="hm-label">{label}</span>}
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {to && <Link to={to} className="hm-link">{cta} <ArrowRight size={15} /></Link>}
    </Reveal>
  );
}

function ProductCard({ p, tag, onCart, onWish }) {
  const sale = p.salePrice && Number(p.salePrice) < p.price;
  const off = sale ? Math.round((1 - Number(p.salePrice) / p.price) * 100) : 0;
  return (
    <article className="hm-product">
      <div className="hm-product__media">
        <Link to={p.link} tabIndex={-1} aria-hidden="true"><Img src={p.image} alt="" /></Link>
        <span className="hm-product__tag">{tag}</span>
        <button className="hm-wish" aria-label={`Add ${p.name} to wishlist`} onClick={() => onWish(p)}>
          <Heart size={17} strokeWidth={1.4} />
        </button>
        <button className="hm-bag" onClick={() => onCart(p)}>
          <ShoppingBag size={15} strokeWidth={1.5} /> Add to bag
        </button>
      </div>
      <Link to={p.link} className="hm-product__info">
        <h3>{p.name}</h3>
        <div className="hm-price">
          {sale ? (<><strong>{money(p.salePrice)}</strong><s>{money(p.price)}</s><em>{off}% off</em></>)
                : <strong>{money(p.price)}</strong>}
        </div>
        {p.sizes.length > 0 && <div className="hm-sizes">{p.sizes.join("  ·  ")}</div>}
      </Link>
    </article>
  );
}

function Products({ items, loading, tag, data }) {
  if (loading) return <div className="hm-products">{Array.from({ length: 4 }, (_, i) => <div className="hm-skel" key={i} />)}</div>;
  if (!items.length) return null;
  return (
    <div className="hm-products">
      {items.slice(0, 8).map((p, i) => (
        <Reveal key={p.id} delay={(i % 4) * 80}>
          <ProductCard p={p} tag={tag} onCart={data.addToCart} onWish={data.toggleWishlist} />
        </Reveal>
      ))}
    </div>
  );
}

function Newsletter({ subscribe, notify }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState({ ok: true, text: "" });
  const [busy, setBusy] = useState(false);
  if (!subscribe) return null; // shown only when an existing newsletter API is wired in useHomeData.js

  const submit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setMsg({ ok: false, text: "Please enter a valid email address." });
    setBusy(true);
    try {
      await subscribe(email);
      setMsg({ ok: true, text: "Thank you. You're on the list." });
      notify("success", "You're subscribed.");
      setEmail("");
    } catch { setMsg({ ok: false, text: "Something went wrong. Please try again." }); }
    setBusy(false);
  };
  return (
    <section className="hm-news">
      <Reveal className="hm-wrap hm-news__inner">
        <h2>A more refined wardrobe starts here.</h2>
        <p>Be the first to discover new arrivals and selected collections.</p>
        <form onSubmit={submit} noValidate>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" aria-label="Email address" />
          <button className="hm-btn hm-btn--gold" disabled={busy}>{busy ? "Subscribing…" : "Subscribe"}</button>
        </form>
        <span className={`hm-news__msg ${msg.ok ? "" : "is-err"}`} role="status">{msg.text}</span>
      </Reveal>
    </section>
  );
}

export default function Home() {
  const data = useHomeData();
  const { categories, featured, newArrivals, reviews, loading } = data;

  return (
    <main className="hm">
      {/* HERO */}
      <section className="hm-hero">
        <div className="hm-hero__media"><Img src={IMG.hero} alt="Model wearing a tailored black shirt" loading="eager" fetchpriority="high" /></div>
        <div className="hm-hero__shade" />
        <div className="hm-wrap hm-hero__inner">
          <div className="hm-hero__copy">
            <span className="hm-label">The art of modern menswear</span>
            <h1>Style is<br />an attitude.</h1>
            <p>Discover a refined collection of men's shirts, designed for effortless confidence and timeless style.</p>
            <div className="hm-hero__actions">
              <Link to="/shop" className="hm-btn hm-btn--gold">Explore the collection</Link>
              <a href="#new-arrivals" className="hm-link hm-link--light">Discover new arrivals <ArrowRight size={15} /></a>
            </div>
          </div>
        </div>
      </section>

      {/* PHILOSOPHY */}
      <section className="hm-sec hm-sec--ivory hm-philo">
        <Reveal className="hm-wrap hm-philo__grid">
          <div><span className="hm-label">Our philosophy</span><h2>Less, but better.</h2></div>
          <div className="hm-philo__text">
            <span className="hm-rule" />
            <p>Thoughtfully selected styles. Refined details. Everyday comfort. Discover shirts that bring sophistication to every occasion.</p>
          </div>
        </Reveal>
      </section>

      {/* COLLECTIONS (real categories) */}
      {(loading || categories.length > 0) && (
        <section className="hm-sec">
          <div className="hm-wrap">
            <Head label="Shop the collection" title="Discover your style" to="/shop" cta="View all" />
            <div className="hm-cats">
              {loading ? Array.from({ length: 4 }, (_, i) => <div className="hm-skel" key={i} />) :
                categories.slice(0, 4).map((c, i) => (
                  <Reveal key={c.id} delay={i * 100} className="hm-cats__cell">
                    <Link to={c.link} className="hm-cat">
                      <Img src={c.image} alt={c.name} />
                      <div className="hm-cat__shade" />
                      <div className="hm-cat__info"><h3>{c.name}</h3><span>Shop collection <ArrowUpRight size={14} /></span></div>
                    </Link>
                  </Reveal>
                ))}
            </div>
          </div>
        </section>
      )}

      {/* SIGNATURE EDIT */}
      {(loading || featured.length > 0) && (
        <section className="hm-sec hm-sec--ivory">
          <div className="hm-wrap">
            <Head label="Featured" title="The signature edit" sub="A considered collection of modern essentials." to="/shop" cta="Shop all" />
            <Products items={featured} loading={loading} tag="Featured" data={data} />
          </div>
        </section>
      )}

      {/* BLACK GOLD CAMPAIGN */}
      <section className="hm-campaign">
        <div className="hm-campaign__media"><Img src={IMG.campaign} alt="Model wearing a refined white shirt" /></div>
        <div className="hm-campaign__shade" />
        <Reveal className="hm-wrap hm-campaign__copy">
          <h2>The details<br />make the difference.</h2>
          <p>Exceptional style begins with the pieces you choose.</p>
          <Link to="/shop" className="hm-btn hm-btn--gold">Discover the collection</Link>
        </Reveal>
      </section>

      {/* NEW ARRIVALS */}
      {(loading || newArrivals.length > 0) && (
        <section className="hm-sec" id="new-arrivals">
          <div className="hm-wrap">
            <Head label="Just in" title="New season. New perspective." to="/shop" cta="View all" />
            <Products items={newArrivals} loading={loading} tag="New" data={data} />
          </div>
        </section>
      )}

      {/* OCCASIONS */}
      <section className="hm-sec hm-sec--ivory">
        <div className="hm-wrap">
          <Head label="Occasions" title="Style for every occasion" />
          <div className="hm-occ">
            {occasions.map((o, i) => (
              <Reveal key={o.name} delay={i * 110}>
                <Link to={o.link} className="hm-occ__item">
                  <div className="hm-occ__img"><Img src={o.image} alt={o.name} /></div>
                  <span className="hm-occ__no">0{i + 1} —</span>
                  <h3>{o.name}</h3>
                  <p>{o.text}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <section className="hm-benefits">
        <div className="hm-wrap hm-benefits__row">
          {benefits.map(({ Icon, title }) => (
            <div className="hm-benefit" key={title}>
              <Icon size={24} strokeWidth={1.2} /><h3>{title}</h3>
            </div>
          ))}
        </div>
      </section>

      {/* REVIEWS (real data only) */}
      {reviews.length > 0 && (
        <section className="hm-sec hm-sec--ivory">
          <div className="hm-wrap">
            <Head label="Reviews" title="The words that matter." />
            <div className="hm-reviews">
              {reviews.slice(0, 3).map((r, i) => (
                <Reveal key={r.id} delay={i * 100} className="hm-review">
                  <div className="hm-stars" aria-label={`${r.rating} out of 5`}>
                    {Array.from({ length: 5 }, (_, k) => <Star key={k} size={14} fill={k < r.rating ? "currentColor" : "none"} />)}
                  </div>
                  <p>{r.text}</p><strong>{r.name}</strong>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <Newsletter subscribe={data.subscribe} notify={data.notify} />
    </main>
  );
}
