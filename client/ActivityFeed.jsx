import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  FileText,
  Users,
  Boxes,
  BookOpen,
  Activity,
  SlidersHorizontal,
} from "lucide-react";
import { useWorkspace } from "../contexts/Workspace";
import { Avatar, Badge, PanelHead, Empty } from "./UI";
import { routeFor, when } from "../lib/api";
const meta = {
  note: {
    verb: "shared a new note",
    label: "Notes Marketplace",
    tone: "blue",
    icon: FileText,
  },
  study: {
    verb: "is looking for study partners",
    label: "Study Partners",
    tone: "violet",
    icon: Users,
  },
  capstone: {
    verb: "posted a project opportunity",
    label: "Capstone Connect",
    tone: "mint",
    icon: Boxes,
  },
  book: {
    verb: "listed a book for lending",
    label: "Book Lending",
    tone: "sand",
    icon: BookOpen,
  },
};
export default function ActivityFeed({ full = false }) {
  const { data } = useWorkspace(),
    [tab, setTab] = useState("All activity");
  const items = data.activity
    .filter(
      (a) =>
        tab === "All activity" ||
        (tab === "Notes"
          ? a.kind === "note"
          : tab === "Requests"
            ? ["study", "capstone"].includes(a.kind)
            : a.kind === "book"),
    )
    .slice(0, full ? 60 : 5);
  return (
    <section className="panel feed-panel">
      <PanelHead
        title="Campus activity"
        icon={Activity}
        to={full ? undefined : "/feed"}
      />
      <div className="feed-tabs">
        {["All activity", "Notes", "Requests", "Lending"].map((t) => (
          <button
            className={t === tab ? "selected" : ""}
            onClick={() => setTab(t)}
            key={t}
          >
            {t}
          </button>
        ))}
      </div>
      <div>
        {items.map((item) => {
          const m = meta[item.kind],
            p = data.people.find((p) => p.id === item.actorId);
          const I = m.icon;
          return (
            <Link
              className="activity-row"
              key={item.id}
              to={routeFor(item.kind) + "/" + item.targetId}
            >
              <div className="activity-avatar">
                <Avatar person={p} size={36} />
                <span className={`avatar-stamp ${m.tone}`}>
                  <I size={9} />
                </span>
              </div>
              <div className="activity-content">
                <div className="activity-by">
                  <strong>{p?.name || "Student"}</strong> <span>{m.verb}</span>
                </div>
                <h3>{item.title}</h3>
                <div className="activity-meta">
                  <Badge tone={m.tone}>{item.course}</Badge>
                  <span className="meta-dot">·</span>
                  <span>{m.label}</span>
                </div>
              </div>
              <time>{when(item.createdAt)}</time>
            </Link>
          );
        })}
        {!items.length && (
          <Empty text="New community contributions will appear here." />
        )}
      </div>
      {!full && (
        <Link className="feed-footer" to="/feed">
          Explore all activity <ArrowUpRight size={14} />
        </Link>
      )}
    </section>
  );
}
