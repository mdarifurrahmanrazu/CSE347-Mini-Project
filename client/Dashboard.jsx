import { useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  ArrowUpRight,
  Plus,
  FileText,
  BookMarked,
  Trophy,
  ArrowRight,
  GraduationCap,
  Star,
} from "lucide-react";
import { useWorkspace } from "../contexts/Workspace";
import { ModuleArt, NoteCover } from "../components/Art";
import campusCourtyard from "../assets/ewu-courtyard.webp";
import { PanelHead, Avatar, Rating, Badge, Modal } from "../components/UI";
import ActivityFeed from "../components/ActivityFeed";
import { NoteForm } from "../components/Forms";
import { cash } from "../lib/api";
export const modules = [
  {
    type: "note",
    title: "Notes Marketplace",
    sub: "Discover and share notes",
    to: "/notes",
    tone: "blue",
  },
  {
    type: "study",
    title: "Study Partners",
    sub: "Find your study circle",
    to: "/study",
    tone: "violet",
  },
  {
    type: "capstone",
    title: "Capstone Connect",
    sub: "Build your project team",
    to: "/capstone",
    tone: "mint",
  },
  {
    type: "book",
    title: "Book Lending",
    sub: "Borrow and lend books",
    to: "/books",
    tone: "sand",
  },
];
export function ContributorList({ all = false }) {
  const { data } = useWorkspace();
  return (
    <div className="contributor-list">
      {data.contributors.slice(0, all ? 30 : 3).map((p, i) => (
        <Link to={"/people/" + p.id} key={p.id} className="contributor-row">
          <span className={`rank rank-${i}`}>
            {String(i + 1).padStart(2, "0")}
          </span>
          <Avatar person={p} size={32} />
          <span className="grow">
            <strong>{p.name}</strong>
            <small>{p.count} notes shared</small>
          </span>
          <Rating value={p.score} />
        </Link>
      ))}
    </div>
  );
}
export default function Dashboard() {
  const { user, data } = useWorkspace();
  const [upload, setUpload] = useState(false),
    [ranking, setRanking] = useState(false);
  const recent = [...data.notes]
    .filter((n) => !n.removed)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 3);
  return (
    <div className="dashboard">
      <section className="welcome">
        <div className="welcome-grid" />
        <img
          className="campus-drawing"
          src={campusCourtyard}
          alt="Sage-green sketch of the East West University courtyard"
        />
        <div className="welcome-copy">
          <div className="semester-pill">
            <span />
            {data.settings.semester} Semester
          </div>
          <h1>
            Welcome back, {user.name.split(" ")[0]}
            <span className="welcome-period">.</span>
          </h1>
          <p>Your academic community, all in one place.</p>
          <div className="welcome-date">
            <CalendarDays size={14} />
            {new Date().toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </div>
        </div>
      </section>
      <div className="section-label">
        <h2>Your workspace</h2>
        <button className="text-link" onClick={() => setUpload(true)}>
          <Plus size={14} />
          Upload notes
        </button>
      </div>
      <div className="module-grid">
        {modules.map((m) => (
          <Link className={`module-card ${m.tone}`} to={m.to} key={m.type}>
            <div className="module-top">
              <ModuleArt type={m.type} />
              <ArrowUpRight size={16} />
            </div>
            <h3>{m.title}</h3>
            <p>{m.sub}</p>
          </Link>
        ))}
      </div>
      <div className="dashboard-columns">
        <ActivityFeed />
        <div className="right-column">
          <section className="panel recent-notes">
            <PanelHead title="Recent notes" icon={BookMarked} to="/notes" />
            <div className="recent-list">
              {recent.map((n) => (
                <Link className="recent-note" to={"/notes/" + n.id} key={n.id}>
                  <NoteCover note={n} />
                  <div className="recent-info">
                    <small>{n.course}</small>
                    <h3>{n.title}</h3>
                    <div className="note-mini-meta">
                      <span className={n.price ? "mini-paid" : "mini-free"}>
                        {n.price ? cash(n.price) : "Free"}
                      </span>
                      <i />{" "}
                      {n.rating ? (
                        <Rating value={n.rating} />
                      ) : (
                        <span>{n.pages} pages</span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
          <section className="panel top-contributors">
            <div className="panel-heading">
              <h2>
                <Trophy className="trophy" size={18} />
                Top contributors
              </h2>
              <button
                className="subtle-link"
                onClick={() => setRanking(true)}
                aria-label="View contributor ranking"
              >
                <ArrowUpRight size={16} />
              </button>
            </div>
            <ContributorList />
          </section>
        </div>
      </div>
      <footer className="page-footer">
        <span>Campus Sync</span> · Built for the East West University community{" "}
        <span className="footer-right">CSE 347 · Fall 2026</span>
      </footer>
      {upload && <NoteForm onClose={() => setUpload(false)} />}{" "}
      {ranking && (
        <Modal
          title="Top contributors"
          subtitle="Ranked by verified-buyer ratings, weighted with five reviews at the campus average."
          onClose={() => setRanking(false)}
        >
          <ContributorList all />
        </Modal>
      )}
    </div>
  );
}
