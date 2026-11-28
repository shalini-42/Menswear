import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  LockKeyhole,
  MapPin,
  Home,
  Sparkles,
  Shirt,
  Package,
  Heart,
  RotateCcw,
  X,
  AlertTriangle,
} from "lucide-react";

import api from "../../services/api";
import "./Profile.css";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const initialForm = {
  first_name: "",
  last_name: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  landmark: "",
};

export default function Profile() {
  const [profile, setProfile] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    landmark: "",
    role: "",
  });

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Dialog Modal State (Confirm Reset Changes)
  const [showResetDialog, setShowResetDialog] = useState(false);
  const resetDialogRef = useRef(null);
  const resetTriggerRef = useRef(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Focus Trapping & Restoration for Reset Dialog
  useEffect(() => {
    document.body.style.overflow = showResetDialog ? "hidden" : "unset";

    if (showResetDialog && resetDialogRef.current) {
      const focusables = resetDialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        const timer = setTimeout(() => focusables[0].focus(), 30);

        const handleKeyDown = (e) => {
          if (e.key === "Escape") {
            setShowResetDialog(false);
            return;
          }

          if (e.key === "Tab") {
            const currentFocusables = Array.from(
              resetDialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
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
    } else if (!showResetDialog && resetTriggerRef.current) {
      resetTriggerRef.current.focus();
    }
  }, [showResetDialog]);

  const getFormData = (data) => ({
    first_name: data.first_name || "",
    last_name: data.last_name || "",
    phone: data.phone || "",
    address: data.address || "",
    city: data.city || "",
    state: data.state || "",
    pincode: data.pincode || "",
    landmark: data.landmark || "",
  });

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get("auth/profile/");
      const data = response.data;
      setProfile(data);
      setForm(getFormData(data));
    } catch (error) {
      console.error("Profile loading failed:", error);
      showToast(
        error.response?.data?.detail ||
          "Unable to load your atelier profile. Please try again.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.first_name.trim()) {
      showToast("Please enter your first name.", "error");
      return;
    }

    if (!form.last_name.trim()) {
      showToast("Please enter your last name.", "error");
      return;
    }

    if (
      form.phone.trim() &&
      !/^[0-9]{10,15}$/.test(form.phone.trim())
    ) {
      showToast("Enter a valid 10-15 digit phone number.", "error");
      return;
    }

    if (form.pincode.trim() && !/^[0-9]{6}$/.test(form.pincode.trim())) {
      showToast("Enter a valid 6-digit postal PIN code.", "error");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        landmark: form.landmark.trim(),
      };

      const response = await api.patch("auth/profile/", payload);
      setProfile(response.data);
      setForm(getFormData(response.data));

      showToast("Your tailored delivery profile has been updated.");
    } catch (error) {
      console.error("Profile update failed:", error);
      const data = error.response?.data;
      const message =
        data?.detail ||
        data?.phone?.[0] ||
        data?.first_name?.[0] ||
        data?.last_name?.[0] ||
        data?.address?.[0] ||
        data?.city?.[0] ||
        data?.state?.[0] ||
        data?.pincode?.[0] ||
        data?.landmark?.[0] ||
        "Unable to update your profile. Please try again.";

      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const confirmResetForm = () => {
    setForm(getFormData(profile));
    setShowResetDialog(false);
    showToast("Unsaved edits have been reverted to saved profile.", "info");
  };

  const fullName =
    `${profile.first_name || ""} ${profile.last_name || ""}`.trim() ||
    profile.username ||
    "Gentleman";

  if (loading) {
    return (
      <main className="prf-luxe-page">
        <div className="prf-loading-wrap" role="status" aria-live="polite">
          <div className="prf-gold-spinner" />
          <p>Accessing your Atelier Member Passport...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="prf-luxe-page">
      <div className="prf-container">
        {/* Top Breadcrumb Bar */}
        <div className="prf-topbar">
          <Link to="/shop" className="prf-back-link">
            <ArrowLeft size={16} />
            <span>RETURN TO SHIRT COLLECTION</span>
          </Link>

          <div className="prf-brand-badge">
            <Shirt size={14} className="gold-icon" />
            <span>ÉLAN BOYS ATELIER</span>
          </div>
        </div>

        {/* Hero Header */}
        <section className="prf-hero-header">
          <div className="prf-hero-content">
            <div className="prf-gold-chip">
              <Sparkles size={12} />
              <span>ATELIER ACCOUNT CONCIERGE</span>
            </div>
            <h1>Bespoke Member Profile</h1>
            <p>Manage your tailored sizing records, saved delivery addresses, and personal credentials.</p>
          </div>

          <div className="prf-quick-nav-pills">
            <Link to="/my-orders" className="quick-pill">
              <Package size={15} />
              <span>My Orders</span>
            </Link>
            <Link to="/wishlist" className="quick-pill">
              <Heart size={15} />
              <span>Saved Shirts</span>
            </Link>
          </div>
        </section>

        {/* Main Two-Column Layout */}
        <div className="prf-layout-grid">
          {/* Left Column: Member Card & Summary */}
          <aside className="prf-sidebar-card">
            <div className="prf-avatar-ring">
              <div className="prf-avatar-circle">
                {fullName.charAt(0).toUpperCase()}
              </div>
            </div>

            <h2 className="prf-member-name">{fullName}</h2>
            <p className="prf-member-email">{profile.email || "Email unverified"}</p>

            <div className="prf-member-role-pill">
              <ShieldCheck size={14} />
              <span>{profile.role === "admin" ? "Master Atelier Admin" : "Boys Club VIP Member"}</span>
            </div>

            <div className="prf-sidebar-divider" />

            <div className="prf-audit-rows">
              <div className="audit-row">
                <span className="audit-label">MEMBER HANDLE</span>
                <strong className="audit-value">@{profile.username || "anonymous"}</strong>
              </div>

              <div className="audit-row">
                <span className="audit-label">DEFAULT CITY</span>
                <strong className="audit-value">{profile.city || "Not configured"}</strong>
              </div>

              <div className="audit-row">
                <span className="audit-label">POSTAL CODE</span>
                <strong className="audit-value">{profile.pincode || "Not configured"}</strong>
              </div>
            </div>

            <div className="prf-sidebar-cta">
              <Link to="/my-orders" className="btn-sidebar-orders">
                <Package size={16} />
                <span>Track Active Orders</span>
              </Link>
            </div>
          </aside>

          {/* Right Column: Editable Account & Address Form */}
          <section className="prf-form-section">
            <form onSubmit={handleSubmit} className="prf-main-form">
              {/* Card 1: Personal Credentials */}
              <div className="prf-card">
                <div className="prf-card-header">
                  <div>
                    <span className="card-kicker">PERSONAL IDENTITY</span>
                    <h2>Client Details</h2>
                    <p className="card-desc">Personal details used for delivery notifications and tailoring concierge.</p>
                  </div>
                  <UserRound size={22} className="gold-icon" />
                </div>

                <div className="prf-form-grid">
                  <div className="prf-field">
                    <label htmlFor="first_name">
                      First Name <span className="req">*</span>
                    </label>
                    <div className="prf-input-wrap">
                      <UserRound size={16} className="input-icon" />
                      <input
                        id="first_name"
                        name="first_name"
                        type="text"
                        placeholder="e.g. David"
                        value={form.first_name}
                        onChange={handleChange}
                        maxLength={150}
                        required
                      />
                    </div>
                  </div>

                  <div className="prf-field">
                    <label htmlFor="last_name">
                      Last Name <span className="req">*</span>
                    </label>
                    <div className="prf-input-wrap">
                      <UserRound size={16} className="input-icon" />
                      <input
                        id="last_name"
                        name="last_name"
                        type="text"
                        placeholder="e.g. Harrison"
                        value={form.last_name}
                        onChange={handleChange}
                        maxLength={150}
                        required
                      />
                    </div>
                  </div>

                  <div className="prf-field full-width">
                    <label htmlFor="phone">Phone / Mobile for Courier Updates</label>
                    <div className="prf-input-wrap">
                      <Phone size={16} className="input-icon" />
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        placeholder="10-digit mobile number"
                        value={form.phone}
                        onChange={handleChange}
                        maxLength={15}
                      />
                    </div>
                    <small className="field-hint">Used by express couriers for OTP and shipment dispatch updates.</small>
                  </div>

                  {/* Read-Only Username */}
                  <div className="prf-field">
                    <label htmlFor="username">Account Username</label>
                    <div className="prf-input-wrap readonly">
                      <UserRound size={16} className="input-icon" />
                      <input
                        id="username"
                        type="text"
                        value={profile.username || ""}
                        readOnly
                        aria-readonly="true"
                      />
                      <LockKeyhole size={14} className="lock-icon" />
                    </div>
                  </div>

                  {/* Read-Only Email */}
                  <div className="prf-field">
                    <label htmlFor="email">Verified Email</label>
                    <div className="prf-input-wrap readonly">
                      <Mail size={16} className="input-icon" />
                      <input
                        id="email"
                        type="email"
                        value={profile.email || ""}
                        readOnly
                        aria-readonly="true"
                      />
                      <LockKeyhole size={14} className="lock-icon" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Saved Delivery Address */}
              <div className="prf-card">
                <div className="prf-card-header">
                  <div>
                    <span className="card-kicker">DISPATCH DESTINATION</span>
                    <h2>Default Delivery Address</h2>
                    <p className="card-desc">Your default address pre-populates checkout for one-click shirt orders.</p>
                  </div>
                  <MapPin size={22} className="gold-icon" />
                </div>

                <div className="prf-form-grid">
                  <div className="prf-field full-width">
                    <label htmlFor="address">Street Address / House & Apartment</label>
                    <div className="prf-input-wrap">
                      <Home size={16} className="input-icon" />
                      <input
                        id="address"
                        name="address"
                        type="text"
                        placeholder="Villa / Flat number, street, locality"
                        value={form.address}
                        onChange={handleChange}
                        maxLength={500}
                      />
                    </div>
                  </div>

                  <div className="prf-field">
                    <label htmlFor="city">City</label>
                    <div className="prf-input-wrap">
                      <MapPin size={16} className="input-icon" />
                      <input
                        id="city"
                        name="city"
                        type="text"
                        placeholder="e.g. Mumbai"
                        value={form.city}
                        onChange={handleChange}
                        maxLength={100}
                      />
                    </div>
                  </div>

                  <div className="prf-field">
                    <label htmlFor="state">State / Province</label>
                    <div className="prf-input-wrap">
                      <MapPin size={16} className="input-icon" />
                      <input
                        id="state"
                        name="state"
                        type="text"
                        placeholder="e.g. Maharashtra"
                        value={form.state}
                        onChange={handleChange}
                        maxLength={100}
                      />
                    </div>
                  </div>

                  <div className="prf-field">
                    <label htmlFor="pincode">Postal PIN Code</label>
                    <div className="prf-input-wrap">
                      <MapPin size={16} className="input-icon" />
                      <input
                        id="pincode"
                        name="pincode"
                        type="text"
                        inputMode="numeric"
                        placeholder="6-digit PIN"
                        value={form.pincode}
                        onChange={handleChange}
                        maxLength={6}
                      />
                    </div>
                  </div>

                  <div className="prf-field">
                    <label htmlFor="landmark">Nearby Landmark</label>
                    <div className="prf-input-wrap">
                      <MapPin size={16} className="input-icon" />
                      <input
                        id="landmark"
                        name="landmark"
                        type="text"
                        placeholder="e.g. Near Royal Club"
                        value={form.landmark}
                        onChange={handleChange}
                        maxLength={150}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Action Controls */}
              <div className="prf-actions-bar">
                <button
                  ref={resetTriggerRef}
                  type="button"
                  className="btn-prf-reset"
                  onClick={() => setShowResetDialog(true)}
                  disabled={saving}
                  aria-haspopup="dialog"
                >
                  <RotateCcw size={15} />
                  <span>Reset Changes</span>
                </button>

                <button
                  type="submit"
                  className="btn-prf-save"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <RefreshCw size={16} className="spinning" />
                      <span>Saving to Atelier...</span>
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      <span>Save Member Profile</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Security Guarantee Card */}
            <div className="prf-security-shield">
              <ShieldCheck size={22} className="gold-icon" />
              <div>
                <strong>Atelier Privacy & Security Protocol</strong>
                <p>Your address coordinates and client identity are encrypted and used solely for boutique shirt tailoring and insured courier delivery.</p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* ======================================================== */}
      {/* RESET CHANGES CONFIRMATION DIALOG MESSAGE BOX MODAL      */}
      {/* ======================================================== */}
      {showResetDialog && (
        <div
          className="prf-dialog-backdrop"
          onClick={() => setShowResetDialog(false)}
        >
          <div
            ref={resetDialogRef}
            className="prf-dialog-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
            aria-describedby="reset-dialog-desc"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="dialog-close-btn"
              onClick={() => setShowResetDialog(false)}
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>

            <div className="dialog-alert-crest" aria-hidden="true">
              <AlertTriangle size={30} />
            </div>

            <span className="dialog-kicker">DISCARD EDITS</span>
            <h2 id="reset-dialog-title">Revert Unsaved Changes?</h2>

            <p id="reset-dialog-desc" className="dialog-copy">
              Are you sure you want to discard your edits? All fields will be restored to your currently saved atelier profile.
            </p>

            <div className="dialog-buttons-row">
              <button
                type="button"
                className="btn-dialog-back"
                onClick={() => setShowResetDialog(false)}
              >
                Keep Editing
              </button>

              <button
                type="button"
                className="btn-dialog-confirm-reset"
                onClick={confirmResetForm}
              >
                Revert Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Notification Toast */}
      {toast && (
        <div className={`prf-floating-toast ${toast.type}`} role="status">
          {toast.type === "error" ? (
            <AlertCircle size={18} className="toast-icon error" />
          ) : (
            <CheckCircle2 size={18} className="toast-icon success" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setToast(null)}
            aria-label="Dismiss message"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </main>
  );
}
