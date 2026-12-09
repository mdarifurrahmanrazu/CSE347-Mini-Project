import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  Plus,
  Bookmark,
  Download,
  FileText,
  ChevronLeft,
  LockKeyhole,
  Flag,
  PenLine,
  Trash2,
  Star,
  ShieldCheck,
  Eye,
  BookOpen,
  ArrowRight,
  Upload,
} from "lucide-react";
import { useWorkspace } from "../contexts/Workspace";
import { NoteCover } from "../components/Art";
import {
  Btn,
  PageHead,
  Avatar,
  Badge,
  Rating,
  Modal,
  Field,
  Empty,
  ErrorBox,
  useAction,
} from "../components/UI";
import { NoteForm, ReportForm } from "../components/Forms";
import { api, cash, day, downloadNote } from "../lib/api";
import { Checkout } from "./Payments";
import NoteReader from "../components/NoteReader";
export function NoteCard({ n }) {
  const { data, mutate, say } = useWorkspace();
  const p = data.people.find((p) => p.id === n.ownerId);
  return (
    <article className="note-card panel">
      <div className={"cover-area " + n.tone}>
        <Link to={"/notes/" + n.id} aria-label={`Open ${n.title}`}>
          <NoteCover note={n} large />
        </Link>
        <button
          className={"save-btn " + (n.saved ? "is-saved" : "")}
          title={n.saved ? "Remove from saved" : "Save note"}
          onClick={() =>
            mutate(
              "/notes",
              { action: "save", id: n.id },
              "post",
              n.saved
                ? "Removed from saved notes."
                : "Note saved to your library.",
            ).catch((e) => say(e.message))
          }
        >
          <Bookmark size={16} fill={n.saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="note-card-body">
        <div className="between">
          <Badge tone={n.tone}>{n.course}</Badge>
          <Rating value={n.rating} />
        </div>
        <Link to={"/notes/" + n.id}>
          <h3>{n.title}</h3>
        </Link>
        <p>{n.topic}</p>
        <div className="byline">
          <Avatar person={p} size={22} />
          <span>{p?.name}</span>
        </div>
        <div className="note-card-bottom">
          <span>
            <FileText size={13} />
            {n.pages} pages
          </span>
          <b className={n.price ? "" : "free"}>
            {n.price ? cash(n.price) : "Free"}
          </b>
        </div>
      </div>
    </article>
  );
}
export default function Marketplace() {
  const { data } = useWorkspace();
  const [q, setQ] = useState(""),
    [type, setType] = useState("All notes"),
    [sort, setSort] = useState("Newest"),
    [extra, setExtra] = useState(false),
    [dept, setDept] = useState(""),
    [sem, setSem] = useState(""),
    [rating, setRating] = useState(0),
    [form, setForm] = useState(false);
  const notes = data.notes
    .filter(
      (n) =>
        !n.removed &&
        `${n.title} ${n.course} ${n.topic} ${n.department}`
          .toLowerCase()
          .includes(q.toLowerCase()) &&
        (type === "All notes" ||
          (type === "Free" ? n.price === 0 : n.price > 0)) &&
        (!dept || n.department === dept) &&
        (!sem || n.semester === sem) &&
        n.rating >= rating,
    )
    .sort((a, b) =>
      sort === "Highest rated"
        ? b.rating - a.rating
        : sort === "Price: low to high"
          ? a.price - b.price
          : b.createdAt - a.createdAt,
    );
  return (
    <>
      <PageHead
        eyebrow="ACADEMIC RESOURCES"
        title="Notes Marketplace"
        description="Great notes, shared by your university community."
        action={
          <Btn onClick={() => setForm(true)}>
            <Upload size={16} />
            Upload notes
          </Btn>
        }
      />
      <div className="toolbar">
        <div className="search-field grow">
          <Search size={17} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by title, course, or topic"
          />
        </div>
        <Btn
          variant={extra ? "soft" : "secondary"}
          onClick={() => setExtra(!extra)}
        >
          <SlidersHorizontal size={15} />
          Filters
        </Btn>
        <select
          aria-label="Sort notes"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option>Newest</option>
          <option>Highest rated</option>
          <option>Price: low to high</option>
        </select>
      </div>
      {extra && (
        <div className="filter-panel">
          <Field label="Department">
            <select value={dept} onChange={(e) => setDept(e.target.value)}>
              <option value="">All departments</option>
              {[...new Set(data.notes.map((n) => n.department))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
          <Field label="Semester">
            <select value={sem} onChange={(e) => setSem(e.target.value)}>
              <option value="">All semesters</option>
              {[...new Set(data.notes.map((n) => n.semester))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
          <Field label="Minimum rating">
            <select value={rating} onChange={(e) => setRating(+e.target.value)}>
              <option value="0">Any rating</option>
              <option value="4">4 stars & above</option>
              <option value="4.5">4.5 stars & above</option>
            </select>
          </Field>
        </div>
      )}
      <div className="list-tabs">
        <div className="pills">
          {["All notes", "Free", "Paid"].map((t) => (
            <button
              key={t}
              className={type === t ? "on" : ""}
              onClick={() => setType(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <span>{notes.length} resources</span>
      </div>
      <div className="notes-grid">
        {notes.map((n) => (
          <NoteCard n={n} key={n.id} />
        ))}
      </div>
      {!notes.length && (
        <Empty
          title="No notes found"
          text="Try a different course, topic, or filter."
        />
      )}
      {form && <NoteForm onClose={() => setForm(false)} />}
    </>
  );
}
function ImagePreview({ n }) {
  const [img, setImg] = useState(""),
    [err, setErr] = useState("");
  useEffect(() => {
    let active = true,
      url;
    api
      .get("/notes", {
        params: { id: n.id, action: "preview" },
        responseType: "blob",
      })
      .then((r) => {
        url = URL.createObjectURL(r.data);
        if (active) setImg(url);
      })
      .catch((e) => setErr(e.message));
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [n.id]);
  return err ? (
    <ErrorBox>{err}</ErrorBox>
  ) : img ? (
    <img
      className="uploaded-preview"
      src={img}
      alt="Reduced-resolution first page preview"
    />
  ) : (
    <p>Loading preview…</p>
  );
}
export function NoteDetail() {
  const { id } = useParams(),
    { data, user, mutate, refresh, say } = useWorkspace(),
    nav = useNavigate(),
    a = useAction();
  const [dialog, setDialog] = useState(""),
    [target, setTarget] = useState(null),
    [stars, setStars] = useState(5);
  const n = data.notes.find((n) => n.id === id),
    p = data.purchases.find(
      (p) =>
        p.noteId === id &&
        ["paid", "pending verification", "pending"].includes(p.status),
    );
  useEffect(() => {
    if (p?.pdfStatus === "Processing") {
      const timer = setTimeout(
        () => refresh().catch((e) => say(e.message)),
        4200,
      );
      return () => clearTimeout(timer);
    }
  }, [p?.pdfStatus, refresh, say]);
  if (!n)
    return (
      <Empty
        title="Note unavailable"
        text="This resource may have been removed. Existing buyers can find it in My Library."
      />
    );
  const by = data.people.find((x) => x.id === n.ownerId),
    own = n.ownerId === user.id;
  const unlocked =
    own || !n.price || (p?.status === "paid" && p.pdfStatus === "Ready");
  const reviews = data.reviews.filter((r) => r.noteId === id);
  const mine = reviews.find((r) => r.buyerId === user.id);
  return (
    <>
      <Link className="back-link" to="/notes">
        <ChevronLeft size={15} />
        Notes Marketplace
      </Link>
      <div className="detail-hero panel">
        <div className={"detail-cover " + n.tone}>
          <NoteCover note={n} large />
        </div>
        <div className="detail-intro">
          <div className="inline">
            <Badge tone={n.tone}>{n.course}</Badge>
            <Badge>{n.semester}</Badge>
            {n.removed && <Badge>Archived</Badge>}
          </div>
          <h1>{n.title}</h1>
          <p>{n.description}</p>
          <Link className="byline" to={"/people/" + by?.id}>
            <Avatar person={by} size={26} />
            {by?.name}
            <span>·</span>
            {n.department}
          </Link>
          <div className="detail-metadata">
            <Rating value={n.rating} />
            <span>{reviews.length} reviews</span>
            <span>·</span>
            <FileText size={14} />
            {n.pages} pages
          </div>
          <div className="detail-actions">
            {unlocked ? (
              <Btn busy={a.busy} onClick={() => a.run(() => downloadNote(n))}>
                <Download size={16} />
                Download PDF
              </Btn>
            ) : p?.status === "pending verification" ? (
              <Badge tone="sand">Pending verification</Badge>
            ) : p?.status === "paid" ? (
              <Btn disabled>Processing PDF…</Btn>
            ) : (
              <Btn onClick={() => setDialog("buy")}>
                <LockKeyhole size={15} />
                {p?.status === "pending"
                  ? "Resume checkout"
                  : `Get notes · ${cash(n.price)}`}
              </Btn>
            )}
            {own ? (
              <>
                <Btn variant="secondary" onClick={() => setDialog("edit")}>
                  <PenLine size={15} />
                  Edit
                </Btn>
                {!n.removed && (
                  <button
                    className="icon-btn"
                    title="Remove note"
                    onClick={() => setDialog("remove")}
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </>
            ) : (
              <Btn
                variant="secondary"
                onClick={() =>
                  a.run(() =>
                    mutate(
                      "/notes",
                      { id, action: "save" },
                      "post",
                      n.saved ? "Bookmark removed." : "Saved to your library.",
                    ),
                  )
                }
              >
                <Bookmark size={15} fill={n.saved ? "currentColor" : "none"} />
                {n.saved ? "Saved" : "Save"}
              </Btn>
            )}
          </div>
          <ErrorBox>{a.error}</ErrorBox>
        </div>
      </div>
      <div className="detail-columns">
        <section className="panel padded">
          <div className="title-row">
            <h2>
              <Eye size={18} />
              Note preview
            </h2>
            <Badge>{n.hasPdf ? "PDF overview" : "Page 1 preview"}</Badge>
          </div>
          {n.hasImages ? (
            <ImagePreview n={n} />
          ) : (
            <div className="paper-preview">
              <small>{n.course} / STUDY NOTES</small>
              <h3>{n.topic}</h3>
              <p>{n.previewText}</p>
              <div className="paper-lines" />
            </div>
          )}
          <p className="muted small">
            {unlocked
              ? "Your PDF includes every page of this resource."
              : "A limited preview. Full pages unlock after a verified purchase."}
          </p>
          {unlocked && (
            <Btn variant="secondary" onClick={() => setDialog("read")}>
              <BookOpen size={15} />
              Read all {n.pages} pages
            </Btn>
          )}
        </section>
        <section className="panel padded">
          <h2>Resource details</h2>
          <dl className="details-list">
            {[
              ["Course", n.course],
              ["Topic", n.topic],
              ["Department", n.department],
              ["Semester", n.semester],
              ["Published", day(n.createdAt)],
              ["Price", n.price ? cash(n.price) : "Free"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <button
            className="quiet-btn"
            onClick={() => {
              setTarget({ targetType: "note", targetId: id });
              setDialog("report");
            }}
          >
            <Flag size={13} />
            Report this note
          </button>
        </section>
      </div>
      <section className="panel padded">
        <div className="title-row">
          <h2>
            Student reviews <span className="count">{reviews.length}</span>
          </h2>
          {p?.status === "paid" && (
            <Btn
              variant="secondary"
              onClick={() => {
                setStars(mine?.rating || 5);
                setDialog("review");
              }}
            >
              {mine ? "Edit your review" : "Write a review"}
            </Btn>
          )}
        </div>
        {reviews.map((r) => {
          const person = data.people.find((x) => x.id === r.buyerId);
          return (
            <div className="review" key={r.id}>
              <Avatar person={person} size={31} />
              <div className="grow">
                <strong>{person?.name}</strong>
                <div className="review-stars">
                  {"★".repeat(r.rating)}
                  {"☆".repeat(5 - r.rating)} <small>Verified buyer</small>
                </div>
                <p>{r.comment}</p>
              </div>
              <button
                className="icon-btn"
                title="Report review"
                onClick={() => {
                  setTarget({ targetType: "review", targetId: r.id });
                  setDialog("report");
                }}
              >
                <Flag size={13} />
              </button>
            </div>
          );
        })}
        {!reviews.length && (
          <Empty
            title="No reviews yet"
            text="Reviews are shared by verified buyers."
          />
        )}
      </section>
      {dialog === "buy" && <Checkout note={n} onClose={() => setDialog("")} />}{" "}
      {dialog === "read" && (
        <NoteReader note={n} onClose={() => setDialog("")} />
      )}
      {dialog === "edit" && <NoteForm note={n} onClose={() => setDialog("")} />}{" "}
      {dialog === "report" && (
        <ReportForm {...target} onClose={() => setDialog("")} />
      )}{" "}
      {dialog === "remove" && (
        <Modal title="Remove this note?" onClose={() => setDialog("")}>
          <p className="modal-copy">
            It will disappear from the marketplace. Existing buyers keep their
            purchased PDF.
          </p>
          <ErrorBox>{a.error}</ErrorBox>
          <div className="form-actions">
            <Btn variant="secondary" onClick={() => setDialog("")}>
              Keep note
            </Btn>
            <Btn
              variant="danger"
              busy={a.busy}
              onClick={() =>
                a.run(async () => {
                  await mutate(
                    "/notes",
                    { id },
                    "delete",
                    "Note removed from the marketplace.",
                  );
                  nav("/library");
                })
              }
            >
              Remove note
            </Btn>
          </div>
        </Modal>
      )}
      {dialog === "review" && (
        <Modal
          title={mine ? "Edit your review" : "Review this note"}
          onClose={() => setDialog("")}
        >
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault();
              const comment = new FormData(e.currentTarget).get("comment");
              a.run(async () => {
                await mutate(
                  "/notes",
                  {
                    action: "review",
                    purchaseId: p.id,
                    rating: stars,
                    comment,
                  },
                  "post",
                  "Your review is saved.",
                );
                setDialog("");
              });
            }}
          >
            <div className="star-picker">
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  type="button"
                  aria-label={`${v} stars`}
                  key={v}
                  onClick={() => setStars(v)}
                >
                  <Star size={28} fill={v <= stars ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
            <Field label="Your review">
              <textarea
                name="comment"
                rows={4}
                maxLength={600}
                defaultValue={mine?.comment}
              />
            </Field>
            <ErrorBox>{a.error}</ErrorBox>
            <Btn busy={a.busy}>Save review</Btn>
          </form>
        </Modal>
      )}
    </>
  );
}
