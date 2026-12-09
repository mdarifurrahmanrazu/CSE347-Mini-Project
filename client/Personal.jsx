import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FolderOpen,
  Download,
  Plus,
  Check,
  X,
  LockKeyhole,
  Mail,
  UserRound,
  ShieldCheck,
  BookOpen,
  ArrowUpRight,
  FileText,
  Phone,
  KeyRound,
} from "lucide-react";
import { useWorkspace } from "../contexts/Workspace";
import {
  PageHead,
  Modal,
  Field,
  Btn,
  Avatar,
  Badge,
  ErrorBox,
  useAction,
  Empty,
} from "../components/UI";
import { NoteCard } from "./Marketplace";
import { NoteForm } from "../components/Forms";
import { RefundForm } from "./Payments";
import { cash, day, downloadNote, routeFor, when } from "../lib/api";
export function Library() {
  const { data, user, refresh, say } = useWorkspace(),
    a = useAction();
  const [tab, setTab] = useState("Purchases"),
    [upload, setUpload] = useState(false),
    [refund, setRefund] = useState(null);
  const processing = data.purchases.some(
    (p) => p.status === "paid" && p.pdfStatus === "Processing",
  );
  useEffect(() => {
    if (processing) {
      const t = setTimeout(() => refresh().catch((e) => say(e.message)), 4200);
      return () => clearTimeout(t);
    }
  }, [processing, refresh, say]);
  const ns = data.notes.filter((n) =>
    tab === "Saved notes" ? n.saved : n.ownerId === user.id,
  );
  return (
    <>
      <PageHead
        eyebrow="PERSONAL WORKSPACE"
        title="My Library"
        description="Your purchased resources, saved notes, and contributions."
        action={
          <Btn onClick={() => setUpload(true)}>
            <Plus size={16} />
            Upload notes
          </Btn>
        }
      />
      <div className="pills spaced">
        {["Purchases", "Saved notes", "My uploads"].map((t) => (
          <button
            key={t}
            className={t === tab ? "on" : ""}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <ErrorBox>{a.error}</ErrorBox>
      {tab === "Purchases" ? (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>Note / transaction</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.purchases.map((p) => {
                const n = data.notes.find((n) => n.id === p.noteId);
                const r = data.refunds.find((r) => r.purchaseId === p.id);
                return (
                  <tr key={p.id}>
                    <td>
                      <Link to={"/notes/" + p.noteId}>
                        {n?.title || "Archived resource"}
                      </Link>
                      <small>
                        {p.trx} · {day(p.createdAt)}
                      </small>
                    </td>
                    <td>{cash(p.amount)}</td>
                    <td>
                      <Badge tone={p.status === "paid" ? "mint" : "sand"}>
                        {p.status === "paid" ? p.pdfStatus : p.status}
                      </Badge>
                      {r && <small>Refund {r.status}</small>}
                    </td>
                    <td>
                      <div className="table-actions">
                        {p.status === "paid" && (
                          <>
                            <button
                              className="text-link"
                              disabled={p.pdfStatus !== "Ready" || a.busy}
                              onClick={() => a.run(() => downloadNote(n))}
                            >
                              <Download size={14} />
                              PDF
                            </button>
                            {!r && Date.now() - p.paidAt < 86400000 && (
                              <button
                                className="quiet-btn"
                                onClick={() => setRefund(p)}
                              >
                                Refund
                              </button>
                            )}
                          </>
                        )}
                        {p.status === "pending" && (
                          <Link to={"/notes/" + p.noteId} className="text-link">
                            Resume
                          </Link>
                        )}
                        {p.status === "pending verification" && (
                          <small>Awaiting administrator</small>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!data.purchases.length && (
            <Empty
              title="Your library starts here"
              text="Verified purchases and protected PDF downloads appear here."
            />
          )}
        </div>
      ) : (
        <>
          <div className="notes-grid">
            {ns.map((n) => (
              <NoteCard n={n} key={n.id} />
            ))}
          </div>
          {!ns.length && (
            <Empty
              title={
                tab === "Saved notes" ? "No saved notes" : "No uploads yet"
              }
              text={
                tab === "Saved notes"
                  ? "Bookmark resources in the notes marketplace."
                  : "Upload your first set of course notes."
              }
            />
          )}
        </>
      )}
      {upload && <NoteForm onClose={() => setUpload(false)} />}{" "}
      {refund && (
        <RefundForm purchase={refund} onClose={() => setRefund(null)} />
      )}
    </>
  );
}
export function Requests() {
  const { data, user, mutate } = useWorkspace(),
    a = useAction(),
    [tab, setTab] = useState("Incoming");
  const rows = data.requests.filter((r) =>
    tab === "Incoming" ? r.ownerId === user.id : r.senderId === user.id,
  );
  return (
    <>
      <PageHead
        title="My Requests"
        eyebrow="PERSONAL WORKSPACE"
        description="Manage study connections, project interests, and book loans."
      />
      <div className="pills spaced">
        {["Incoming", "Sent"].map((t) => (
          <button
            key={t}
            className={tab === t ? "on" : ""}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <ErrorBox>{a.error}</ErrorBox>
      <div className="stack">
        {rows.map((r) => {
          const p = data.posts.find((p) => p.id === r.postId),
            person = data.people.find(
              (x) => x.id === (r.ownerId === user.id ? r.senderId : r.ownerId),
            );
          if (!p) return null;
          return (
            <article className="panel request-row" key={r.id}>
              <Avatar size={40} person={person} />
              <div className="grow">
                <div className="inline">
                  <Link to={"/people/" + person.id}>
                    <strong>{person.name}</strong>
                  </Link>
                  <Badge tone="mint">{r.status}</Badge>
                </div>
                <Link to={routeFor(p.kind) + "/" + p.id}>
                  <h3>{p.title}</h3>
                </Link>
                <small className="muted">
                  {p.course} · {when(r.createdAt)}
                </small>
                {["accepted", "lent"].includes(r.status) && person.contact && (
                  <div className="privacy-note">
                    <ShieldCheck size={14} />
                    {person.contact.email} · {person.contact.mobile}
                  </div>
                )}
              </div>
              <div className="request-actions">
                {tab === "Incoming" &&
                  r.status === "pending" &&
                  ["accepted", "rejected"].map((s) => (
                    <Btn
                      key={s}
                      variant={s === "accepted" ? "soft" : "secondary"}
                      busy={a.busy}
                      onClick={() =>
                        a.run(() =>
                          mutate(
                            "/community",
                            { action: "decision", requestId: r.id, status: s },
                            "put",
                            `Request ${s}.`,
                          ),
                        )
                      }
                    >
                      {s === "accepted" ? <Check size={14} /> : <X size={14} />}{" "}
                      {s === "accepted" ? "Accept" : "Reject"}
                    </Btn>
                  ))}
                {tab === "Incoming" &&
                  p.kind === "book" &&
                  ["accepted", "lent"].includes(r.status) && (
                    <Btn
                      busy={a.busy}
                      onClick={() =>
                        a.run(() =>
                          mutate(
                            "/community",
                            {
                              action:
                                r.status === "accepted" ? "lend" : "return",
                              id: p.id,
                            },
                            "put",
                            "Book status updated.",
                          ),
                        )
                      }
                    >
                      {r.status === "accepted"
                        ? "Mark as lent"
                        : "Mark as returned"}
                    </Btn>
                  )}
              </div>
            </article>
          );
        })}
        {!rows.length && (
          <Empty
            title={`No ${tab.toLowerCase()} requests`}
            text="Connect with a study group, a project, or a book listing to get started."
          />
        )}
      </div>
    </>
  );
}
export function Profile() {
  const { data, user, mutate } = useWorkspace(),
    { id } = useParams(),
    a = useAction();
  const [modal, setModal] = useState(""),
    [challenge, setChallenge] = useState(null);
  const own = !id || id === user.id;
  const p = own ? user : data.people.find((p) => p.id === id);
  if (!p) return <Empty title="Student not found" />;
  const n = data.notes.filter((n) => n.ownerId === p.id && !n.removed);
  return (
    <>
      <PageHead
        title={own ? "My Profile" : "Student profile"}
        description={
          own
            ? "Manage your academic identity and collaboration interests."
            : "Academic contributions and collaboration interests."
        }
      />
      <section className="panel profile-top">
        <Avatar person={p} size={70} />
        <div>
          <Badge tone="mint">
            {p.role === "student"
              ? p.emailOnly
                ? "Student · email-only access"
                : "Verified student"
              : p.role}
          </Badge>
          <h1>{p.name}</h1>
          <p>
            {p.department} · East West University · {p.semester}
          </p>
        </div>
      </section>
      {own ? (
        <div className="detail-columns">
          <section className="panel padded">
            <h2>Academic profile</h2>
            <form
              className="form"
              onSubmit={(e) => {
                e.preventDefault();
                const b = Object.fromEntries(new FormData(e.currentTarget));
                a.run(() =>
                  mutate("/profile", b, "put", "Your profile was updated."),
                );
              }}
            >
              <Field label="Full name">
                <input
                  name="name"
                  defaultValue={p.name}
                  required
                  minLength={2}
                />
              </Field>
              <div className="form-grid">
                <Field label="Department">
                  <input
                    name="department"
                    defaultValue={p.department}
                    required
                  />
                </Field>
                <Field label="Semester / batch">
                  <input name="semester" defaultValue={p.semester} required />
                </Field>
              </div>
              <Field label="Skills">
                <input name="skills" defaultValue={p.skills} />
              </Field>
              <Field label="Project interests">
                <input name="interests" defaultValue={p.interests} />
              </Field>
              <Field label="About you">
                <textarea name="bio" rows={3} defaultValue={p.bio} />
              </Field>
              <ErrorBox>{a.error}</ErrorBox>
              <Btn busy={a.busy}>Save profile</Btn>
            </form>
          </section>
          <section className="panel padded account-settings">
            <h2>Account & privacy</h2>
            <div>
              <small>University email</small>
              <strong>{p.email}</strong>
            </div>
            <div>
              <small>Student ID</small>
              <strong>
                {p.studentId ||
                  (p.role === "student" ? "Not provided" : "Staff account")}
              </strong>
            </div>
            <div>
              <small>Private mobile</small>
              <strong>{p.mobile || "Not provided"}</strong>
            </div>
            <p className="privacy-note">
              <LockKeyhole size={16} />
              Your contact information is private until a connection is
              accepted.
            </p>
            <Btn
              variant="secondary"
              onClick={() => {
                setChallenge(null);
                setModal("mobile");
              }}
            >
              <Phone size={15} />
              Update mobile
            </Btn>
            {!p.emailOnly && (
              <Btn variant="secondary" onClick={() => setModal("password")}>
                <KeyRound size={15} />
                Change password
              </Btn>
            )}
          </section>
        </div>
      ) : (
        <section className="panel padded">
          <h2>About {p.name.split(" ")[0]}</h2>
          <p className="body-text">{p.bio}</p>
          <h3>Skills & interests</h3>
          <div className="tag-row">
            {`${p.skills},${p.interests}`
              .split(",")
              .filter(Boolean)
              .map((v) => (
                <Badge tone="mint" key={v}>
                  {v.trim()}
                </Badge>
              ))}
          </div>
          <div className="privacy-note">
            {p.contact ? (
              <>
                <Mail size={15} />
                {p.contact.email} · {p.contact.mobile}
              </>
            ) : (
              <>
                <LockKeyhole size={15} />
                Contact details are private until a request is accepted.
              </>
            )}
          </div>
        </section>
      )}
      {!own && (
        <>
          <div className="section-label">
            <h2>Shared notes</h2>
          </div>
          <div className="notes-grid">
            {n.map((n) => (
              <NoteCard n={n} key={n.id} />
            ))}
          </div>
          {!n.length && <Empty title="No shared notes yet" />}
        </>
      )}
      {modal && (
        <Modal
          title={
            modal === "mobile"
              ? "Verify a new mobile number"
              : "Change password"
          }
          onClose={() => setModal("")}
        >
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault();
              const b = Object.fromEntries(new FormData(e.currentTarget));
              a.run(async () => {
                if (modal === "password") {
                  await mutate(
                    "/profile",
                    { ...b, action: "password" },
                    "put",
                    "Password changed. Sign in again.",
                  );
                  setModal("");
                } else if (!challenge) {
                  const r = await mutate(
                    "/profile",
                    { ...b, action: "mobile" },
                    "put",
                  );
                  setChallenge(r);
                } else {
                  await mutate(
                    "/auth",
                    {
                      ...b,
                      action: "mobileVerify",
                      challengeId: challenge.challengeId,
                    },
                    "post",
                    "Mobile number verified.",
                  );
                  setModal("");
                }
              });
            }}
          >
            {modal === "password" ? (
              <>
                <Field label="Current password">
                  <input name="current" type="password" required />
                </Field>
                <Field label="New password">
                  <input
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    maxLength={72}
                  />
                </Field>
              </>
            ) : challenge ? (
              <>
                <div className="notice">
                  Development inbox: {challenge.developmentCode}. No email was
                  sent.
                </div>
                <Field label="Verification code">
                  <input
                    name="code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    required
                  />
                </Field>
              </>
            ) : (
              <Field label="New mobile number">
                <input
                  name="mobile"
                  pattern="01[3-9][0-9]{8}"
                  required
                  placeholder="01700000101"
                />
              </Field>
            )}
            <ErrorBox>{a.error}</ErrorBox>
            <Btn busy={a.busy}>
              {modal === "password"
                ? "Update password"
                : challenge
                  ? "Verify number"
                  : "Request verification code"}
            </Btn>
          </form>
        </Modal>
      )}
    </>
  );
}
