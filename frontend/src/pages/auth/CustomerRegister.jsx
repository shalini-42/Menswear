import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  LoaderCircle,
  AlertTriangle,
  Check,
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
    radial-gradient(ellipse at 85% 0%, rgba(212,175,55,.20), transparent 55%),
    radial-gradient(ellipse at 0% 100%, rgba(212,175,55,.12), transparent 50%),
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

@keyframes elan-pop {
  from { opacity: 0; transform: translateY(10px) scale(.98); }
  to   { opacity: 1; transform: none; }
}
.elan-pop { animation: elan-pop .22s ease-out both; }

@media (prefers-reduced-motion: reduce) {
  .elan-pop { animation: none; }
}
`;

const inputClass =
  "w-full border border-neutral-300 bg-white py-3.5 pl-11 pr-4 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#d4af37]";

// Label + icon + input wrapper (defined outside the page so inputs keep focus while typing)
function Field({ label, icon: Icon, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-black">
        {label}
      </label>

      <div className="relative">
        <Icon
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
        />
        {children}
      </div>
    </div>
  );
}

export default function CustomerRegister() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    username: "",
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
    confirm_password: "",
  });

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await register(form);
      setSuccess("Your account has been created. Please sign in.");
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      const data = err.response?.data;
      const messages = data
        ? Object.entries(data).flatMap(([key, value]) =>
            Array.isArray(value)
              ? value
              : [typeof value === "string" ? value : key]
          )
        : [];

      setError(messages.join(" ") || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Close the error dialog with Escape
  useEffect(() => {
    if (!error) return;
    const onKey = (e) => {
      if (e.key === "Escape") setError("");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [error]);

  return (
    <main className="elan-auth grid min-h-screen bg-white lg:grid-cols-[1fr_1.15fr]">
      <style>{themeCss}</style>

      {/* VISUAL PANEL (stays in view while the form scrolls) */}

      <section className="elan-visual relative hidden overflow-hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-end lg:px-14 lg:py-14">

        <span
          className="elan-display elan-monogram absolute -left-6 -top-6"
          aria-hidden="true"
        >
          É
        </span>

        <div className="relative max-w-lg">
          <p className="text-xs font-medium tracking-[0.3em] text-[#d4af37]">
            THE ÉLAN EXPERIENCE
          </p>

          <h1 className="elan-display mt-5 text-6xl font-semibold leading-[1.05] text-white">
            Make every appearance unforgettable.
          </h1>

          <div className="elan-gold-rule my-8 max-w-xs" />

          <p className="max-w-sm text-sm leading-7 text-neutral-400">
            Elevate your everyday wardrobe with considered style.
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
            Make every appearance unforgettable.
          </p>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:py-14">

          <div className="w-full max-w-xl">

            <Link
              to="/"
              className="elan-display hidden text-4xl font-semibold tracking-wide text-black lg:inline-block"
            >
              ÉLAN<span className="text-[#d4af37]">.</span>
            </Link>

            <p className="text-xs font-medium tracking-[0.26em] text-[#b8922a] lg:mt-10">
              JOIN ÉLAN
            </p>

            <h2 className="elan-display mt-3 text-4xl font-semibold text-black sm:text-5xl">
              Create your account
            </h2>

            <p className="auth-description mt-3 text-sm text-neutral-500">
              A more considered way to shop menswear.
            </p>

            <div className="elan-gold-rule my-7" />

            <form onSubmit={handleSubmit} className="space-y-5">

              <div className="form-grid grid gap-5 sm:grid-cols-2">
                <Field label="First name" icon={User}>
                  <input
                    name="first_name"
                    value={form.first_name}
                    onChange={update}
                    autoComplete="given-name"
                    placeholder="First name"
                    required
                    className={inputClass}
                  />
                </Field>

                <Field label="Last name" icon={User}>
                  <input
                    name="last_name"
                    value={form.last_name}
                    onChange={update}
                    autoComplete="family-name"
                    placeholder="Last name"
                    required
                    className={inputClass}
                  />
                </Field>
              </div>

              <Field label="Username" icon={User}>
                <input
                  name="username"
                  value={form.username}
                  onChange={update}
                  autoComplete="username"
                  placeholder="Choose a username"
                  required
                  className={inputClass}
                />
              </Field>

              <Field label="Email address" icon={Mail}>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={update}
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  className={inputClass}
                />
              </Field>

              <Field label="Phone number" icon={Phone}>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={update}
                  autoComplete="tel"
                  placeholder="Optional"
                  className={inputClass}
                />
              </Field>

              <div className="grid gap-5 sm:grid-cols-2">

                <Field label="Password" icon={Lock}>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={update}
                    autoComplete="new-password"
                    placeholder="Create a password"
                    required
                    className={inputClass}
                  />
                </Field>

                <Field label="Confirm password" icon={Lock}>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="confirm_password"
                    value={form.confirm_password}
                    onChange={update}
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    required
                    className={`${inputClass} pr-12`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-neutral-400 transition hover:text-black"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </Field>

              </div>

              <button
                className="auth-submit flex w-full items-center justify-center gap-2.5 bg-black px-6 py-4 text-sm font-semibold tracking-wider text-[#d4af37] transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={loading}
              >
                {loading && (
                  <LoaderCircle size={18} className="animate-spin" />
                )}

                {loading ? "Creating account..." : "CREATE ACCOUNT"}

                {!loading && <ArrowRight size={18} />}
              </button>

            </form>

            <p className="auth-switch mt-8 text-center text-sm text-neutral-500">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-black underline decoration-[#d4af37] decoration-2 underline-offset-4 transition hover:text-[#b8922a]"
              >
                Sign in
              </Link>
            </p>

          </div>

        </div>

      </section>

      {/* SUCCESS DIALOG */}

      {success && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-label="Account created"
        >

          <div className="elan-pop w-full max-w-sm bg-white shadow-2xl">

            <div className="h-1 bg-gradient-to-r from-black via-[#d4af37] to-black" />

            <div className="p-7 text-center sm:p-8">

              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center border border-[#d4af37] bg-black text-[#d4af37]">
                <Check size={28} />
              </div>

              <h2 className="elan-display text-3xl font-semibold text-black">
                Welcome to ÉLAN
              </h2>

              <p className="mt-3 text-sm leading-6 text-neutral-500">
                {success}
              </p>

              <button
                onClick={() => navigate("/login")}
                className="mt-7 flex w-full items-center justify-center gap-2 bg-black px-6 py-3 text-sm font-semibold text-[#d4af37] transition hover:bg-neutral-800"
              >
                Go to sign in
                <ArrowRight size={17} />
              </button>

            </div>

          </div>

        </div>

      )}

      {/* ERROR DIALOG */}

      {error && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-label="Registration failed"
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
                Registration failed
              </h2>

              <p className="mt-3 max-h-40 overflow-y-auto text-sm leading-6 text-neutral-500">
                {error}
              </p>

              <button
                onClick={() => setError("")}
                className="mt-7 w-full bg-black px-6 py-3 text-sm font-semibold text-[#d4af37] transition hover:bg-neutral-800"
              >
                Review details
              </button>

            </div>

          </div>

        </div>

      )}

    </main>
  );
}
