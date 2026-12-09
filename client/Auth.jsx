import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  GraduationCap,
  ShieldCheck,
  Eye,
  EyeOff,
  ChevronLeft,
} from "lucide-react";
import { BrandMark } from "../components/Art";
import campusCourtyard from "../assets/ewu-courtyard.webp";
import { Btn, Field, ErrorBox, useAction, Modal } from "../components/UI";
import { useWorkspace } from "../contexts/Workspace";
import { api } from "../lib/api";
export default function Auth() {
  const { data, refresh, say } = useWorkspace(),
    nav = useNavigate(),
    loc = useLocation(),
    a = useAction();
  const mode = loc.pathname.slice(1) || "login";
  const [credentials, setCredentials] = useState(false);
  const quick = mode === "login" && !credentials;
  const [challenge, setChallenge] = useState(null),
    [email, setEmail] = useState(""),
    [pw, setPw] = useState(""),
    [visible, setVisible] = useState(false),
    [demo, setDemo] = useState(false),
    [clock, setClock] = useState(Date.now());
  useEffect(() => {
    setChallenge(null);
    a.setError("");
  }, [mode]);
  useEffect(() => {
    if (challenge) {
      const t = setInterval(() => setClock(Date.now()), 1000);
      return () => clearInterval(t);
    }
  }, [challenge]);
  const wait = challenge
    ? Math.max(0, Math.ceil((challenge.resendAt - clock) / 1000))
    : 0;
  const title = challenge
    ? mode === "recover"
      ? "Reset your password"
      : "Verify your university email"
    : mode === "register"
      ? "Join your campus community"
      : mode === "recover"
        ? "Recover your account"
        : "Welcome to Campus Sync";
  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    await a.run(async () => {
      const action = challenge
        ? mode === "recover"
          ? "reset"
          : "verify"
        : mode === "register"
          ? "register"
          : mode === "recover"
            ? "recover"
            : quick
              ? "email"
              : "login";
      const { data: r } = await api.post("/auth", {
        ...f,
        action,
        challengeId: challenge?.challengeId,
      });
      if (r.challengeId) {
        setChallenge(r);
        setClock(Date.now());
        return;
      }
      if (action === "reset") {
        say("Password reset. Sign in with your new password.");
        setPw("");
        nav("/login");
        return;
      }
      await refresh();
      nav(r.user?.role === "student" ? "/" : "/admin");
    });
  }
  return (
    <div className="auth-shell">
      <div className="auth-art">
        <Link className="brand" to="/">
          <BrandMark />
          <div>
            <strong>Campus Sync</strong>
            <span>ACADEMIC WORKSPACE</span>
          </div>
        </Link>
        <div className="auth-art-copy">
          <span className="semester-pill">
            <span />
            East West University
          </span>
          <h1>
            A shared space
            <br />
            for bright minds.
          </h1>
          <p>
            Discover notes, find your study circle, and build something great
            together.
          </p>
        </div>
        <img src={campusCourtyard} alt="Sage-green sketch of the East West University courtyard" />
        <small>CSE 347 · Fall 2026</small>
      </div>
      <main className="auth-main">
        <div className="auth-card">
          <div className="eyebrow">UNIVERSITY WORKSPACE</div>
          <h1>{title}</h1>
          <p className="muted">
            {challenge
              ? "Enter the one-time code from the development inbox."
              : mode === "login"
                ? quick
                  ? "Enter your university email or explore Arif’s demo workspace."
                  : "Sign in with your existing student or staff password."
                : mode === "recover"
                  ? "Use your registered university email to request a recovery code."
                  : "Use your student ID and matching university email."}
          </p>
          <form className="form" onSubmit={submit}>
            {challenge ? (
              <>
                <div className="dev-inbox">
                  <b>Development inbox</b>
                  <span>
                    No real email was sent. Your test code is{" "}
                    <strong>{challenge.developmentCode}</strong>.
                  </span>
                </div>
                <Field label="Six-digit code">
                  <input
                    name="code"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                  />
                </Field>
                {mode === "recover" && (
                  <Field label="New password">
                    <input
                      name="password"
                      type="password"
                      minLength={8}
                      maxLength={72}
                      required
                    />
                  </Field>
                )}
                <button
                  className="text-link"
                  type="button"
                  disabled={wait > 0 || a.busy}
                  onClick={() =>
                    a.run(async () => {
                      const { data: r } = await api.post("/auth", {
                        action: "resend",
                        challengeId: challenge.challengeId,
                      });
                      setChallenge(r);
                      setClock(Date.now());
                    })
                  }
                >
                  {wait ? `Resend available in ${wait}s` : "Resend code"}
                </button>
              </>
            ) : (
              <>
                {mode === "register" && (
                  <>
                    <Field label="Full name">
                      <input
                        name="name"
                        required
                        minLength={2}
                        maxLength={65}
                      />
                    </Field>
                    <Field label="Student ID">
                      <input
                        name="studentId"
                        required
                        placeholder="2024-3-60-150"
                      />
                    </Field>
                  </>
                )}
                <Field
                  label={
                    mode === "login" && !quick
                      ? "University or staff email"
                      : "University email"
                  }
                >
                  <input
                    type="email"
                    required
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student-id@std.ewubd.edu"
                    pattern={
                      quick
                        ? "[^@\\s]+@[sS][tT][dD]\\.[eE][wW][uU][bB][dD]\\.[eE][dD][uU]"
                        : undefined
                    }
                    title={
                      quick
                        ? "Use an email ending in @std.ewubd.edu"
                        : undefined
                    }
                    autoComplete="username"
                  />
                </Field>
                {mode === "register" && (
                  <>
                    <div className="form-grid">
                      <Field label="Department">
                        <select name="department">
                          <option>CSE</option>
                          <option>EEE</option>
                          <option>ECE</option>
                          <option>BBA</option>
                          <option>English</option>
                          <option>Pharmacy</option>
                        </select>
                      </Field>
                      <Field label="Semester">
                        <input
                          name="semester"
                          defaultValue="Fall 2026"
                          required
                        />
                      </Field>
                    </div>
                    <Field label="Mobile number">
                      <input
                        type="tel"
                        pattern="01[3-9][0-9]{8}"
                        name="mobile"
                        required
                        placeholder="01XXXXXXXXX"
                      />
                    </Field>
                  </>
                )}
                {quick && (
                  <small className="muted">
                    No password or email verification required. Your library is
                    tied to this browser.
                  </small>
                )}
                {mode !== "recover" && !quick && (
                  <Field label="Password">
                    <div className="password-field">
                      <input
                        name="password"
                        type={visible ? "text" : "password"}
                        required
                        minLength={mode === "register" ? 8 : 1}
                        value={pw}
                        onChange={(e) => setPw(e.target.value)}
                        autoComplete={
                          mode === "register"
                            ? "new-password"
                            : "current-password"
                        }
                      />
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setVisible(!visible)}
                        aria-label="Toggle password visibility"
                      >
                        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </Field>
                )}
                {mode === "login" && !quick && (
                  <Link className="text-link" to="/recover">
                    Forgot password?
                  </Link>
                )}
              </>
            )}
            <ErrorBox>{a.error}</ErrorBox>
            <Btn busy={a.busy}>
              {challenge
                ? mode === "recover"
                  ? "Reset password"
                  : "Verify & continue"
                : mode === "login"
                  ? quick
                    ? "Continue with university email"
                    : "Sign in"
                  : mode === "register"
                    ? "Create student account"
                    : "Send recovery code"}
              <ArrowRight size={15} />
            </Btn>
          </form>
          {quick && !challenge && (
            <>
              <button
                className="btn secondary full-width"
                disabled={a.busy}
                onClick={() =>
                  a.run(async () => {
                    await api.post("/auth", { action: "demo" });
                    await refresh();
                    nav("/", { replace: true });
                  })
                }
              >
                <GraduationCap size={16} />
                Continue as Arif Rahman (demo)
              </button>
              <button
                className="demo-link"
                onClick={() => {
                  setCredentials(true);
                  a.setError("");
                }}
              >
                Staff or existing password account <ArrowRight size={13} />
              </button>
            </>
          )}
          {mode === "login" && !quick && !challenge && (
            <>
              {window.campusGoogle && (
                <button
                  className="btn secondary full-width"
                  onClick={() =>
                    a.run(async () => {
                      await window.campusGoogle();
                      const next = await refresh();
                      nav(next.user?.role === "student" ? "/" : "/admin", {
                        replace: true,
                      });
                    })
                  }
                >
                  Sign in with university Google
                </button>
              )}
              <button className="demo-link" onClick={() => setDemo(true)}>
                <GraduationCap size={16} />
                View test accounts
              </button>
              <p className="auth-switch">
                New to Campus Sync?{" "}
                <Link to="/register">Register as a student</Link>
              </p>
              <button
                className="demo-link"
                onClick={() => {
                  setCredentials(false);
                  a.setError("");
                }}
              >
                Back to passwordless student access
              </button>
            </>
          )}
          {mode !== "login" && (
            <Link to="/login" className="back-link">
              <ChevronLeft size={14} />
              Back to sign in
            </Link>
          )}
          <p className="auth-secure">
            <ShieldCheck size={14} />
            {quick
              ? "Student access · email ownership is not verified"
              : "University academic workspace"}
          </p>
        </div>
      </main>
      {demo && (
        <Modal
          title="Development test accounts"
          subtitle="Use synthetic data only. Select an account, then sign in."
          onClose={() => setDemo(false)}
        >
          {data?.accounts?.map((c) => (
            <button
              className="demo-account"
              key={c.title}
              onClick={() => {
                setEmail(c.email);
                setPw(c.password);
                setDemo(false);
              }}
            >
              <strong>{c.title}</strong>
              <span>{c.email}</span>
              <small>{c.password}</small>
            </button>
          ))}
        </Modal>
      )}
    </div>
  );
}
