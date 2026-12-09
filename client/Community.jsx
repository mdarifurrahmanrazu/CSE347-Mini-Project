import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Search,
  Plus,
  Users,
  BookOpen,
  Boxes,
  MessageCircle,
  ArrowUpRight,
  ShieldCheck,
  LockKeyhole,
  Flag,
  Check,
  Send,
  ChevronLeft,
} from "lucide-react";
import { useWorkspace } from "../contexts/Workspace";
import {
  Avatar,
  Badge,
  PageHead,
  Btn,
  Empty,
  ErrorBox,
  useAction,
  Field,
} from "../components/UI";
import { PostForm, ReportForm } from "../components/Forms";
import { ModuleArt } from "../components/Art";
import { routeFor, when } from "../lib/api";
const info = {
  study: [
    "Study Partners",
    "Find a study circle, tackle a topic, and learn together.",
    "Create request",
    "violet",
  ],
  capstone: [
    "Capstone Connect",
    "Find the right people for your next big academic project.",
    "Share a project",
    "mint",
  ],
  book: [
    "Book Lending",
    "Give a textbook a second chapter in someone else’s semester.",
    "List a book",
    "sand",
  ],
};
export function PostCard({ p, expanded = false }) {
  const { data, user, mutate } = useWorkspace(),
    a = useAction();
  const [report, setReport] = useState(false),
    [comment, setComment] = useState("");
  const by = data.people.find((x) => x.id === p.ownerId);
  const mine = p.ownerId === user.id;
  const sent = data.requests.find(
    (r) =>
      r.postId === p.id &&
      r.senderId === user.id &&
      !["rejected", "returned"].includes(r.status),
  );
  const tone = info[p.kind][3];
  return (
    <article className={"panel post-card " + (expanded ? "expanded" : "")}>
      <div className="between">
        <Link className="post-author" to={"/people/" + by.id}>
          <Avatar person={by} size={36} />
          <span>
            <strong>{by.name}</strong>
            <small>
              {p.department} · {when(p.createdAt)}
            </small>
          </span>
        </Link>
        <Badge tone={p.status === "closed" ? "muted" : tone}>{p.status}</Badge>
      </div>
      <Link to={routeFor(p.kind) + "/" + p.id}>
        <h2>{p.title}</h2>
      </Link>
      <p className="post-body">{p.body}</p>
      <div className="tag-row">
        <Badge tone={tone}>{p.course}</Badge>
        {p.skills?.split(",").map((s) => (
          <Badge key={s}>{s.trim()}</Badge>
        ))}
        {p.kind === "book" && (
          <>
            <Badge>{p.condition}</Badge>
            <span className="small muted">by {p.author}</span>
          </>
        )}
      </div>
      <div className="post-footer">
        {mine ? (
          <Link className="text-link" to="/activity">
            Manage requests <ArrowUpRight size={14} />
          </Link>
        ) : sent ? (
          <Badge tone="mint">
            {sent.status === "queued"
              ? "In waiting queue"
              : `Request ${sent.status}`}
          </Badge>
        ) : (
          <Btn
            variant="soft"
            busy={a.busy}
            disabled={p.status === "closed"}
            onClick={() =>
              a.run(() =>
                mutate(
                  "/community",
                  { action: "respond", id: p.id },
                  "post",
                  "Your request was sent.",
                ),
              )
            }
          >
            {p.kind === "study" ? (
              <Users size={15} />
            ) : p.kind === "capstone" ? (
              <Boxes size={15} />
            ) : (
              <BookOpen size={15} />
            )}{" "}
            {p.kind === "study"
              ? "Request to study"
              : p.kind === "capstone"
                ? "Express interest"
                : ["requested", "lent", "reserved"].includes(p.status)
                  ? "Join waiting queue"
                  : "Request book"}
          </Btn>
        )}
        <Link className="quiet-btn" to={routeFor(p.kind) + "/" + p.id}>
          {p.kind === "capstone" ? (
            <>
              <MessageCircle size={15} />
              {p.comments.length} comments
            </>
          ) : (
            <>
              Details
              <ArrowUpRight size={14} />
            </>
          )}
        </Link>
      </div>
      {expanded && (
        <>
          <div className="privacy-note">
            {by.contact ? (
              <>
                <ShieldCheck size={16} />
                <span>
                  Accepted connection: {by.contact.email} · {by.contact.mobile}
                </span>
              </>
            ) : (
              <>
                <LockKeyhole size={15} />
                <span>
                  Contact details are shared only after a request is accepted.
                </span>
              </>
            )}
          </div>
          {p.kind === "capstone" && (
            <section className="comments">
              <h3>Project discussion</h3>
              {p.comments.map((c) => {
                const person = data.people.find((x) => x.id === c.authorId);
                return (
                  <div className="comment" key={c.id}>
                    <Avatar person={person} size={26} />
                    <div>
                      <strong>{person?.name}</strong>
                      <p>{c.body}</p>
                    </div>
                  </div>
                );
              })}
              <form
                className="comment-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  a.run(async () => {
                    await mutate(
                      "/community",
                      { action: "comment", id: p.id, body: comment },
                      "post",
                      "Comment posted.",
                    );
                    setComment("");
                  });
                }}
              >
                <input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                  maxLength={600}
                  placeholder="Add to the discussion…"
                />
                <Btn busy={a.busy} aria-label="Post comment">
                  <Send size={16} />
                </Btn>
              </form>
            </section>
          )}
          <div className="between">
            {mine && p.kind !== "book" && p.status === "open" && (
              <button
                className="quiet-btn"
                onClick={() =>
                  a.run(() =>
                    mutate(
                      "/community",
                      { action: "close", id: p.id },
                      "put",
                      "Request closed.",
                    ),
                  )
                }
              >
                Close this request
              </button>
            )}
            {!mine && (
              <button className="quiet-btn" onClick={() => setReport(true)}>
                <Flag size={12} />
                Report post
              </button>
            )}
          </div>
        </>
      )}
      <ErrorBox>{a.error}</ErrorBox>
      {report && (
        <ReportForm
          targetType="post"
          targetId={p.id}
          onClose={() => setReport(false)}
        />
      )}
    </article>
  );
}
export default function Community({ kind }) {
  const { data } = useWorkspace(),
    { id } = useParams();
  const [q, setQ] = useState(""),
    [dept, setDept] = useState(""),
    [scope, setScope] = useState("All posts"),
    [form, setForm] = useState(false);
  const [title, desc, cta, tone] = info[kind];
  const posts = data.posts.filter(
    (p) =>
      p.kind === kind &&
      (!dept || p.department === dept) &&
      (scope !== "My posts" || p.ownerId === data.user.id) &&
      `${p.title} ${p.skills} ${p.body} ${p.course} ${p.author || ""}`
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const p = id ? data.posts.find((x) => x.id === id && x.kind === kind) : null;
  if (id)
    return (
      <>
        <Link className="back-link" to={routeFor(kind)}>
          <ChevronLeft size={15} />
          {title}
        </Link>
        {p ? <PostCard p={p} expanded /> : <Empty title="Post unavailable" />}
      </>
    );
  return (
    <>
      <PageHead
        eyebrow="CAMPUS COLLABORATION"
        title={title}
        description={desc}
        action={
          <Btn onClick={() => setForm(true)}>
            <Plus size={16} />
            {cta}
          </Btn>
        }
      />
      <div className={"community-banner " + tone}>
        <ModuleArt type={kind} />
        <div>
          <strong>
            {kind === "study"
              ? "Better study sessions start with a connection."
              : kind === "capstone"
                ? "Different skills. One great project."
                : "A shared shelf for your university."}
          </strong>
          <p>
            {kind === "study"
              ? "Match by course, topic, and semester."
              : kind === "capstone"
                ? "Share project ideas and connect with a complementary teammate."
                : "Request available books or join a waiting queue."}
          </p>
        </div>
      </div>
      <div className="toolbar">
        <div className="search-field grow">
          <Search size={16} />
          <input
            placeholder={
              kind === "capstone"
                ? "Search skills, projects, or interests"
                : kind === "book"
                  ? "Search books, authors, or courses"
                  : "Search courses or study topics"
            }
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter department"
          value={dept}
          onChange={(e) => setDept(e.target.value)}
        >
          <option value="">All departments</option>
          {[...new Set(data.posts.map((p) => p.department))].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <div className="list-tabs">
        <div className="pills">
          {["All posts", "My posts"].map((t) => (
            <button
              key={t}
              className={scope === t ? "on" : ""}
              onClick={() => setScope(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <span>
          {posts.length} {kind === "book" ? "listings" : "posts"}
        </span>
      </div>
      <div className="post-grid">
        {posts.map((p) => (
          <PostCard key={p.id} p={p} />
        ))}
      </div>
      {!posts.length && (
        <Empty
          title="No matching posts"
          text="Try a different keyword or publish the first post."
        />
      )}
      {form && <PostForm kind={kind} onClose={() => setForm(false)} />}
    </>
  );
}
