import {
  HashRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
  Link,
} from "react-router-dom";
import { CheckCircle2, LoaderCircle, RefreshCw } from "lucide-react";
import { WorkspaceProvider, useWorkspace } from "./contexts/Workspace";
import WorkspaceLayout from "./layouts/WorkspaceLayout";
import Dashboard from "./pages/Dashboard";
import Marketplace, { NoteDetail } from "./pages/Marketplace";
import Community from "./pages/Community";
import { Library, Requests, Profile } from "./pages/Personal";
import Earnings from "./pages/Payments";
import Auth from "./pages/Auth";
import Admin from "./pages/Admin";
import Help from "./pages/Help";
import ActivityFeed from "./components/ActivityFeed";
import { BrandMark } from "./components/Art";
import { Btn, PageHead, Empty } from "./components/UI";
import "./styles.css";
function ProtectedRoute({ staff = false }) {
  const { user } = useWorkspace();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" replace />;
  if (staff && user.role === "student") return <Navigate to="/" replace />;
  if (user.role !== "student" && loc.pathname === "/")
    return <Navigate to="/admin" replace />;
  return <Outlet />;
}
function Screen() {
  const { data, error, retry, toast } = useWorkspace();
  if (!data)
    return (
      <div className="boot">
        <div className="boot-brand">
          <BrandMark />
          <strong>Campus Sync</strong>
        </div>
        {error ? (
          <>
            <p>{error}</p>
            <Btn onClick={retry}>
              <RefreshCw size={15} />
              Reconnect
            </Btn>
          </>
        ) : (
          <>
            <LoaderCircle size={20} className="spin" />
            <p>Opening your academic workspace…</p>
          </>
        )}
      </div>
    );
  return (
    <>
      <Routes>
        {["login", "register", "recover"].map((p) => (
          <Route key={p} path={"/" + p} element={<Auth />} />
        ))}
        <Route element={<ProtectedRoute />}>
          <Route element={<WorkspaceLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="notes" element={<Marketplace />} />
            <Route path="notes/:id" element={<NoteDetail />} />
            {[
              ["study", "study"],
              ["capstone", "capstone"],
              ["books", "book"],
            ].map(([path, kind]) => (
              <Route
                key={path}
                path={path + "/:id?"}
                element={<Community kind={kind} key={kind} />}
              />
            ))}
            <Route path="library" element={<Library />} />
            <Route path="activity" element={<Requests />} />
            <Route path="earnings" element={<Earnings />} />
            <Route path="profile" element={<Profile />} />
            <Route path="people/:id" element={<Profile />} />
            <Route path="help" element={<Help />} />
            <Route
              path="feed"
              element={
                <>
                  <PageHead
                    title="Campus activity"
                    description="The latest resources and connections across your campus."
                  />
                  <ActivityFeed full />
                </>
              }
            />
            <Route element={<ProtectedRoute staff />}>
              <Route path="admin/:section?" element={<Admin />} />
            </Route>
            <Route
              path="*"
              element={
                <>
                  <Empty
                    title="Page not found"
                    text="This workspace page does not exist."
                  />
                  <Link className="btn primary" to="/">
                    Back to dashboard
                  </Link>
                </>
              }
            />
          </Route>
        </Route>
      </Routes>
      {toast && (
        <div role="status" className="toast">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
    </>
  );
}
export default function App() {
  return (
    <HashRouter>
      <WorkspaceProvider>
        <Screen />
      </WorkspaceProvider>
    </HashRouter>
  );
}
