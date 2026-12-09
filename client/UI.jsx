import { useEffect, useRef, useState } from "react";
import {
  X,
  LoaderCircle,
  Inbox,
  Check,
  AlertCircle,
  Star,
  ChevronRight,
} from "lucide-react";
import { Link } from "react-router-dom";
export function Avatar({ person, size = 36 }) {
  const name = person?.name?.trim() || "Campus";
  const initials = name.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase();
  return (
    <span
      className="avatar"
      role="img"
      aria-label={name}
      style={{
        width: size,
        height: size,
        minWidth: size,
        fontSize: size * 0.32,
      }}
    >
      {initials}
    </span>
  );
}
export function Badge({ children, tone = "muted" }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function Rating({ value }) {
  return (
    <span className="rating">
      <Star size={12} fill="currentColor" />
      {value ? Number(value).toFixed(1) : "New"}
    </span>
  );
}
export function Modal({ title, subtitle, children, onClose, wide = false }) {
  const box = useRef(null);
  useEffect(() => {
    const active = document.activeElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = setTimeout(
      () =>
        (
          box.current?.querySelector(
            'input:not([type="file"]),textarea,select',
          ) || box.current?.querySelector("button")
        )?.focus(),
      30,
    );
    const handle = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && box.current) {
        const a = [
          ...box.current.querySelectorAll(
            "button:not(:disabled),a[href],input:not(:disabled),textarea,select",
          ),
        ];
        if (!a.length) return;
        if (e.shiftKey && document.activeElement === a[0]) {
          e.preventDefault();
          a.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === a.at(-1)) {
          e.preventDefault();
          a[0].focus();
        }
      }
    };
    document.addEventListener("keydown", handle);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = old;
      document.removeEventListener("keydown", handle);
      active?.focus?.();
    };
  }, []);
  return (
    <div
      className="modal-back"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className={`modal ${wide ? "wide" : ""}`}
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="modal-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            className="icon-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function ErrorBox({ children }) {
  return children ? (
    <div role="alert" className="error-box">
      <AlertCircle size={17} />
      <span>{children}</span>
    </div>
  ) : null;
}
export function Empty({
  title = "Nothing here yet",
  text = "Items will appear here when you get started.",
  icon: Icon = Inbox,
}) {
  return (
    <div className="empty">
      <Icon size={30} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
export function Btn({
  children,
  busy = false,
  variant = "primary",
  className = "",
  ...p
}) {
  return (
    <button
      {...p}
      disabled={busy || p.disabled}
      className={`btn ${variant} ${className}`}
    >
      {busy ? <LoaderCircle className="spin" size={16} /> : null}
      {children}
    </button>
  );
}
export function PageHead({
  eyebrow = "STUDENT WORKSPACE",
  title,
  description,
  action,
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function PanelHead({ title, icon: Icon, link, to, accent = "" }) {
  return (
    <div className="panel-heading">
      <h2>
        {Icon && <Icon size={18} className={accent} />} {title}
      </h2>
      {to && (
        <Link className="text-link" to={to}>
          {link || "View all"} <ChevronRight size={14} />
        </Link>
      )}
    </div>
  );
}
export function useAction() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const run = async (fn) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      return await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run, setError };
}
export function Notice({ children }) {
  return (
    <div className="notice">
      <Check size={16} />
      <span>{children}</span>
    </div>
  );
}
