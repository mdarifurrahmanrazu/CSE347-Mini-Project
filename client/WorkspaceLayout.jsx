import { useState, useEffect, useRef } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  LayoutDashboard,
  BookOpenText,
  Users,
  Boxes,
  LibraryBig,
  FolderOpen,
  ArrowLeftRight,
  Wallet,
  Settings,
  LifeBuoy,
  ChevronsUpDown,
  ChevronDown,
  ChevronRight,
  Bell,
  Search,
  Menu,
  X,
  PanelLeft,
  House,
  GraduationCap,
  ShieldCheck,
  LogOut,
  UserRound,
  CheckCheck,
  BookOpen,
  Command,
  Flag,
  ScrollText,
  SlidersHorizontal,
  Landmark,
  Plus,
  ArrowUpRight,
  UserRoundCog,
  ArrowRight,
} from "lucide-react";
import { useWorkspace } from "../contexts/Workspace";
import { Avatar, Modal, Empty, Btn } from "../components/UI";
import { BrandMark } from "../components/Art";
import { routeFor, when } from "../lib/api";
const navMain = [
  ["/", "Dashboard", LayoutDashboard],
  ["/notes", "Notes Marketplace", BookOpenText],
  ["/study", "Study Partners", Users],
  ["/capstone", "Capstone Connect", Boxes],
  ["/books", "Book Lending", LibraryBig],
];
const navPersonal = [
  ["/library", "My Library", FolderOpen],
  ["/activity", "My Requests", ArrowLeftRight],
  ["/earnings", "Earnings & Payouts", Wallet],
];
const navAdmin = [
  ["/admin", "Overview", LayoutDashboard],
  ["/admin/users", "User Management", Users],
  ["/admin/moderation", "Moderation", Flag],
  ["/admin/finance", "Finance & Payments", Wallet],
  ["/admin/settings", "System Settings", SlidersHorizontal],
  ["/admin/audit", "Audit Trail", ScrollText],
];
function SearchDialog({ onClose }) {
  const { data } = useWorkspace();
  const [q, setQ] = useState("");
  const all = [
    ...data.notes
      .filter((n) => !n.removed)
      .map((n) => ({ ...n, kind: "note" })),
    ...data.posts,
  ];
  const results = all
    .filter((v) =>
      `${v.title} ${v.course} ${v.skills || ""}`
        .toLowerCase()
        .includes(q.toLowerCase()),
    )
    .slice(0, 8);
  return (
    <Modal title="Search your workspace" onClose={onClose}>
      <div className="search-field">
        <Search size={17} />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search notes, projects, books, courses…"
        />
      </div>
      <div className="search-results">
        <div className="eyebrow">
          {q ? "SEARCH RESULTS" : "EXPLORE RESOURCES"}
        </div>
        {results.map((r) => (
          <Link key={r.id} to={routeFor(r.kind) + "/" + r.id} onClick={onClose}>
            <span className="tiny-icon">
              <BookOpen size={17} />
            </span>
            <span>
              <b>{r.title}</b>
              <small>
                {r.course} ·{" "}
                {r.kind === "note"
                  ? "Notes Marketplace"
                  : r.kind === "study"
                    ? "Study Partners"
                    : r.kind === "book"
                      ? "Book Lending"
                      : "Capstone Connect"}
              </small>
            </span>
            <ArrowUpRight size={15} />
          </Link>
        ))}
        {!results.length && (
          <Empty
            title="No matching resources"
            text="Try a course code or a different keyword."
          />
        )}
      </div>
    </Modal>
  );
}
export default function WorkspaceLayout() {
  const { user, data, mutate, say } = useWorkspace(),
    loc = useLocation(),
    nav = useNavigate();
  const [mobile, setMobile] = useState(false),
    [search, setSearch] = useState(false),
    [pop, setPop] = useState("");
  const area = useRef(null);
  const admin = user.role !== "student";
  const unread = data.notifications.filter((n) => !n.read).length;
  useEffect(() => {
    setMobile(false);
    setPop("");
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearch((s) => !s);
      }
      if (e.key === "Escape") {
        setPop("");
        setMobile(false);
      }
    };
    const outside = (e) => {
      if (area.current && !area.current.contains(e.target)) setPop("");
    };
    window.addEventListener("keydown", handler);
    window.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", handler);
      window.removeEventListener("pointerdown", outside);
    };
  }, []);
  const items = admin
    ? navAdmin.filter(
        ([p]) =>
          user.role === "admin" ||
          !["/admin/finance", "/admin/settings"].includes(p),
      )
    : navMain;
  const allNav = [
    ...navMain,
    ...navPersonal,
    ...navAdmin,
    ["/profile", "My Profile"],
    ["/help", "Help & Resources"],
    ["/feed", "Campus Activity"],
    ["/people", "Student Profile"],
  ];
  const crumb =
    allNav
      .filter(([p]) =>
        p === "/"
          ? loc.pathname === "/"
          : loc.pathname === p || loc.pathname.startsWith(p + "/"),
      )
      .sort((a, b) => b[0].length - a[0].length)[0]?.[1] || "Workspace";
  const links = (ls) =>
    ls.map(([to, label, I]) => (
      <NavLink
        end={to === "/" || to === "/admin"}
        key={to}
        to={to}
        className={({ isActive }) => "nav-item" + (isActive ? " active" : "")}
      >
        <I size={18} strokeWidth={1.65} />
        <span>{label}</span>
        {to === "/activity" &&
          data.requests.filter(
            (r) => r.ownerId === user.id && r.status === "pending",
          ).length > 0 && (
            <em>
              {
                data.requests.filter(
                  (r) => r.ownerId === user.id && r.status === "pending",
                ).length
              }
            </em>
          )}
      </NavLink>
    ));
  const logout = async () => {
    try {
      await mutate("/auth", { action: "logout" });
      nav("/login");
    } catch (e) {
      say(e.message);
    }
  };
  const openNotification = async (n) => {
    try {
      await mutate("/workspace", { id: n.id }, "put");
      setPop("");
      nav(n.link);
    } catch (e) {
      say(e.message);
    }
  };
  return (
    <div className="app-shell">
      {mobile && (
        <button
          className="sidebar-shade"
          onClick={() => setMobile(false)}
          aria-label="Close navigation"
        />
      )}
      <aside className={"sidebar" + (mobile ? " open" : "")}>
        <Link className="brand" to={admin ? "/admin" : "/"}>
          <BrandMark />
          <div>
            <strong>Campus Sync</strong>
            <span>ACADEMIC WORKSPACE</span>
          </div>
        </Link>
        <div className="sidebar-nav">
          <div className="nav-kicker">
            {admin ? "ADMINISTRATION" : "WORKSPACE"}
          </div>
          {links(items)}
          {!admin && (
            <>
              <div className="nav-kicker second">PERSONAL</div>
              {links(navPersonal)}
            </>
          )}
          <div className="nav-kicker second">PREFERENCES</div>
          {links([
            ["/profile", "My Profile", UserRound],
            ["/help", "Help & Resources", LifeBuoy],
          ])}
          {user.role !== "student" &&
            !admin &&
            links([["/admin", "Administration", ShieldCheck]])}
        </div>
        <div className="sidebar-foot">
          <div className="university-mark">
            <Landmark size={21} />
          </div>
          <div>
            <strong>East West University</strong>
            <span>University workspace</span>
          </div>
          <span className="university-dot" />
        </div>
      </aside>
      <div className="main-wrap">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="mobile-menu icon-btn"
              onClick={() => setMobile(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>
            <span className="breadcrumb-icon">
              <PanelLeft size={16} />
            </span>
            <span className="crumb-parent">Workspace</span>
            <ChevronRight size={13} />
            <strong>{crumb}</strong>
          </div>
          <div className="top-right" ref={area}>
            <button
              className="global-search"
              onClick={() => setSearch(true)}
              aria-label="Search workspace"
            >
              <Search size={15} />
              <span>Search workspace...</span>
              <kbd>⌘ K</kbd>
            </button>
            <div className="popup-parent">
              <button
                className={
                  "bell-btn icon-btn" + (pop === "bell" ? " pressed" : "")
                }
                onClick={() => setPop(pop === "bell" ? "" : "bell")}
                aria-label={`Notifications, ${unread} unread`}
              >
                <Bell size={19} />
                {unread > 0 && <i />}
              </button>
              {pop === "bell" && (
                <section className="popover notifications-pop">
                  <div className="popover-title">
                    <h3>Notifications</h3>
                    <button
                      title="Mark all as read"
                      className="icon-btn"
                      onClick={() =>
                        mutate(
                          "/workspace",
                          {},
                          "put",
                          "All notifications marked as read.",
                        ).catch((e) => say(e.message))
                      }
                    >
                      <CheckCheck size={17} />
                    </button>
                  </div>
                  {data.notifications.slice(0, 8).map((n) => (
                    <button
                      className={
                        "notification-item " + (!n.read ? "unread" : "")
                      }
                      key={n.id}
                      onClick={() => openNotification(n)}
                    >
                      <strong>{n.title}</strong>
                      <p>{n.message}</p>
                      <small>{when(n.createdAt)}</small>
                    </button>
                  ))}
                  {!data.notifications.length && (
                    <Empty
                      title="You're all caught up"
                      text="New updates will appear here."
                    />
                  )}
                </section>
              )}
            </div>
            <div className="head-divider" />
            <div className="popup-parent">
              <button
                className="account-button"
                onClick={() => setPop(pop === "profile" ? "" : "profile")}
                aria-label="Account menu"
              >
                <Avatar person={user} size={34} />
                <span>
                  <strong>{user.name}</strong>
                  <small>
                    {user.role === "student"
                      ? "Student"
                      : user.role === "admin"
                        ? "Administrator"
                        : "Moderator"}
                  </small>
                </span>
                <ChevronDown size={13} />
              </button>
              {pop === "profile" && (
                <div className="popover account-pop">
                  <div className="account-email">{user.email}</div>
                  <Link to="/profile">
                    <UserRound size={16} />
                    My profile
                  </Link>
                  <Link to="/help">
                    <LifeBuoy size={16} />
                    Project & demo accounts
                  </Link>
                  <button onClick={logout}>
                    <LogOut size={16} />
                    Sign out / switch account
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="main-content">
          <Outlet />
        </main>
      </div>
      {search && <SearchDialog onClose={() => setSearch(false)} />}
    </div>
  );
}
