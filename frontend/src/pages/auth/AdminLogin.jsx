import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  LoaderCircle,
  AlertTriangle,
  User,
  Lock,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

// Theme-only styles (no logic)
const themeCss = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Jost:wght@400;500;600&display=swap');

.elan-login { font-family: 'Jost', system-ui, sans-serif; }
.elan-display { font-family: 'Cormorant Garamond', Georgia, serif; }

.elan-gold-rule {
  height: 1px;
  background: linear-gradient(90deg, transparent, #d4af37 20%, #d4af37 80%, transparent);
}

.elan-login button:focus-visible,
.elan-login input:focus-visible,
.elan-login a:focus-visible {
  outline: 2px solid #d4af37;
  outline-offset: 2px;
}

.elan-hero-bg {
  background:
    radial-gradient(ellipse at 20% 0%, rgba(212,175,55,.18), transparent 55%),
    radial-gradient(ellipse at 100% 100%, rgba(212,175,55,.10), transparent 50%),
    #000;
}

@keyframes elan-pop {
  from { opacity: 0; transform: translateY(10px) scale(.98); }
  to   { opacity: 1; transform: none; }
}
.elan-pop { animation: elan-pop .22s ease-out both; }

@media (prefers-reduced-motion: reduce) {
  .elan-pop { animation: none; }
}
`;

export default function AdminLogin() {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await adminLogin(form);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.non_field_errors?.[0] ||
        "Administrator authentication failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // Close the message dialog with Escape
  useEffect(() => {
    if (!error) return;
    const onKey = (e) => {
      if (e.key === "Escape") setError("");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [error]);

  const inputClass =
    "w-full border border-neutral-300 bg-white py-3.5 pl-11 pr-4 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#d4af37]";

  return (
    <main className="elan-login grid min-h-screen bg-white lg:grid-cols-[1.05fr_1fr]">
      <style>{themeCss}</style>

      {/* BRAND PANEL */}

      <section className="elan-hero-bg relative flex flex-col justify-between px-6 py-8 text-white sm:px-10 lg:min-h-screen lg:px-14 lg:py-12">

        <Link
          to="/"
          className="elan-display text-4xl font-semibold tracking-wide text-white lg:text-5xl"
        >
          ÉLAN<span className="text-[#d4af37]">.</span>
        </Link>

        <div className="hidden lg:block">
          <div className="mb-8 flex h-16 w-16 items-center justify-center border border-[#d4af37] text-[#d4af37]">
            <ShieldCheck size={28} />
          </div>

          <h2 className="elan-display max-w-md text-5xl font-semibold leading-[1.1]">
            The store behind every well-dressed boy.
          </h2>

          <div className="elan-gold-rule my-8 max-w-xs" />

          <p className="max-w-sm text-sm leading-7 text-neutral-400">
            Manage collections, subcategories, products and orders from one place.
          </p>
        </div>

        <p className="hidden text-xs text-neutral-500 lg:block">
          Private area for ÉLAN administrators.
        </p>
      </section>

      {/* FORM PANEL */}

      <section className="flex items-center justify-center bg-[#f6f5f2] px-5 py-10 sm:px-8 lg:bg-white lg:py-12">

        <div className="w-full max-w-md bg-white p-7 shadow-xl shadow-black/5 sm:p-10 lg:p-0 lg:shadow-none">

          <div className="mb-8 flex h-12 w-12 items-center justify-center bg-black text-[#d4af37] lg:hidden">
            <ShieldCheck size={22} />
          </div>

          <p className="text-xs font-medium tracking-[0.26em] text-[#b8922a]">
            SECURE ADMINISTRATION
          </p>

          <h1 className="elan-display mt-3 text-4xl font-semibold text-black sm:text-5xl">
            Administrator sign in
          </h1>

          <p className="mt-3 text-sm text-neutral-500">
            Authorized personnel only.
          </p>

          <div className="elan-gold-rule my-7" />

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label
                htmlFor="admin-username"
                className="mb-2 block text-sm font-semibold text-black"
              >
                Admin username
              </label>

              <div className="relative">
                <User
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                />

                <input
                  id="admin-username"
                  value={form.username}
                  onChange={(e) =>
                    setForm({ ...form, username: e.target.value })
                  }
                  autoComplete="username"
                  placeholder="Enter your username"
                  required
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-2 block text-sm font-semibold text-black"
              >
                Password
              </label>

              <div className="relative">
                <Lock
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                />

                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-neutral-400 transition hover:text-black"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              className="auth-submit flex w-full items-center justify-center gap-2.5 bg-black px-6 py-4 text-sm font-semibold tracking-wider text-[#d4af37] transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={loading}
            >
              {loading ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : null}

              {loading ? "Verifying..." : "ACCESS DASHBOARD"}

              {!loading && <ArrowRight size={18} />}
            </button>

          </form>

          <Link
            to="/"
            className="back-home mt-8 inline-flex items-center gap-2 text-sm text-neutral-500 transition hover:text-black"
          >
            <ArrowLeft size={16} />
            Back to store
          </Link>

        </div>

      </section>

      {/* ERROR MESSAGE DIALOG */}

      {error && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-label="Sign in failed"
          onClick={() => setError("")}
        >

          <div
            className="elan-pop w-full max-w-sm bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="h-1 bg-gradient-to-r from-black via-[#d4af37] to-black" />

            <div className="p-7 text-center sm:p-8">

              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center border border-[#d4af37] bg-black text-[#d4af37]">
                <AlertTriangle size={26} />
              </div>

              <h2 className="elan-display text-3xl font-semibold text-black">
                Sign in failed
              </h2>

              <p className="mt-3 text-sm leading-6 text-neutral-500">
                {error}
              </p>

              <button
                onClick={() => setError("")}
                className="mt-7 w-full bg-black px-6 py-3 text-sm font-semibold text-[#d4af37] transition hover:bg-neutral-800"
              >
                Try again
              </button>

            </div>

          </div>

        </div>

      )}

    </main>
  );
}
