import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  LoaderCircle,
  AlertTriangle,
  User,
  Lock,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

// Theme-only styles (no logic)
const themeCss = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Jost:wght@400;500;600&display=swap');

.elan-auth { font-family: 'Jost', system-ui, sans-serif; }
.elan-display { font-family: 'Cormorant Garamond', Georgia, serif; }

.elan-gold-rule {
  height: 1px;
  background: linear-gradient(90deg, transparent, #d4af37 20%, #d4af37 80%, transparent);
}

.elan-auth button:focus-visible,
.elan-auth input:focus-visible,
.elan-auth a:focus-visible {
  outline: 2px solid #d4af37;
  outline-offset: 2px;
}

.elan-visual {
  background:
    radial-gradient(ellipse at 15% 0%, rgba(212,175,55,.20), transparent 55%),
    radial-gradient(ellipse at 100% 100%, rgba(212,175,55,.12), transparent 50%),
    #000;
}

.elan-monogram {
  font-size: clamp(14rem, 34vw, 30rem);
  line-height: .8;
  color: transparent;
  -webkit-text-stroke: 1px rgba(212,175,55,.28);
  user-select: none;
  pointer-events: none;
}

/* Hide native Edge / Chrome password reveal to prevent duplicate overlapping eyes */
input::-ms-reveal,
input::-ms-clear {
  display: none;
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

export default function CustomerLogin() {
  const { customerLogin } = useAuth();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    username: "",
    password: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await customerLogin(form);
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.non_field_errors?.[0] ||
        "Unable to sign in. Please check your credentials."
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

  const baseInputClass =
    "w-full border border-neutral-300 bg-white py-3.5 pl-11 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37]";

  return (
    <main className="elan-auth grid min-h-screen bg-white lg:grid-cols-[1.1fr_1fr]">
      <style>{themeCss}</style>

      {/* VISUAL PANEL */}
      <section className="elan-visual relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-end lg:px-14 lg:py-14">
        <span
          className="elan-display elan-monogram absolute -right-10 -top-6"
          aria-hidden="true"
        >
          É
        </span>

        <div className="relative max-w-lg">
          <p className="text-xs font-medium tracking-[0.3em] text-[#d4af37]">
            ÉLAN MENSWEAR
          </p>

          <h1 className="elan-display mt-5 text-6xl font-semibold leading-[1.05] text-white">
            Style is a way to say who you are.
          </h1>

          <div className="elan-gold-rule my-8 max-w-xs" />

          <p className="max-w-sm text-sm leading-7 text-neutral-400">
            Discover refined essentials and timeless menswear designed for every occasion.
          </p>
        </div>
      </section>

      {/* FORM PANEL */}
      <section className="flex flex-col bg-white">
        {/* Mobile / tablet brand strip */}
        <div className="elan-visual px-6 py-8 text-center lg:hidden">
          <Link
            to="/"
            className="elan-display text-4xl font-semibold tracking-wide text-white"
          >
            ÉLAN<span className="text-[#d4af37]">.</span>
          </Link>

          <p className="mx-auto mt-3 max-w-xs text-sm text-neutral-400">
            Style is a way to say who you are.
          </p>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:py-12">
          <div className="w-full max-w-md">
            <Link
              to="/"
              className="elan-display hidden text-4xl font-semibold tracking-wide text-black lg:inline-block"
            >
              ÉLAN<span className="text-[#d4af37]">.</span>
            </Link>

            <p className="text-xs font-medium tracking-[0.26em] text-[#b8922a] lg:mt-10">
              WELCOME BACK
            </p>

            <h2 className="elan-display mt-3 text-4xl font-semibold text-black sm:text-5xl">
              Sign in to your account
            </h2>

            <p className="auth-description mt-3 text-sm text-neutral-500">
              Continue your style journey with ÉLAN.
            </p>

            <div className="elan-gold-rule my-7" />

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* USERNAME FIELD */}
              <div>
                <label
                  htmlFor="customer-username"
                  className="mb-2 block text-sm font-semibold text-black"
                >
                  Username
                </label>

                <div className="relative flex items-center">
                  <User
                    size={18}
                    className="pointer-events-none absolute left-4 text-neutral-400"
                  />

                  <input
                    id="customer-username"
                    type="text"
                    placeholder="Enter your username"
                    value={form.username}
                    onChange={(e) =>
                      setForm({ ...form, username: e.target.value })
                    }
                    autoComplete="username"
                    required
                    className={`${baseInputClass} pr-4`}
                  />
                </div>
              </div>

              {/* PASSWORD FIELD WITH PROPER EYE PLACEMENT */}
              <div>
                <label
                  htmlFor="customer-password"
                  className="mb-2 block text-sm font-semibold text-black"
                >
                  Password
                </label>

                <div className="relative flex items-center">
                  <Lock
                    size={18}
                    className="pointer-events-none absolute left-4 text-neutral-400"
                  />

                  <input
                    id="customer-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    autoComplete="current-password"
                    required
                    className={`${baseInputClass} pr-12`}
                  />

                  {/* PIXEL-PERFECT EYE TOGGLE BUTTON */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-neutral-400 transition-colors duration-150 hover:text-black focus:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] focus-visible:ring-inset"
                  >
                    {showPassword ? (
                      <EyeOff size={18} className="stroke-[1.75]" />
                    ) : (
                      <Eye size={18} className="stroke-[1.75]" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="auth-submit flex w-full items-center justify-center gap-2.5 bg-black px-6 py-4 text-sm font-semibold tracking-wider text-[#d4af37] transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={loading}
              >
                {loading && (
                  <LoaderCircle size={18} className="animate-spin" />
                )}

                {loading ? "Signing in..." : "SIGN IN"}

                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <p className="auth-switch mt-8 text-center text-sm text-neutral-500">
              New to ÉLAN?{" "}
              <Link
                to="/register"
                className="font-semibold text-black underline decoration-[#d4af37] decoration-2 underline-offset-4 transition hover:text-[#b8922a]"
              >
                Create an account
              </Link>
            </p>

            <div className="elan-gold-rule mt-8" />

            <Link
              to="/admin/login"
              className="admin-access mt-6 flex items-center justify-center gap-2 text-sm text-neutral-500 transition hover:text-black"
            >
              <ShieldCheck size={16} className="text-[#b8922a]" />
              Administrator access
            </Link>
          </div>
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
                type="button"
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