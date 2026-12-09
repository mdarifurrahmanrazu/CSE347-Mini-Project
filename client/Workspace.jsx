import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { api } from "../lib/api.js";
const Context = createContext(null);
export function WorkspaceProvider({ children }) {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [toast, setToast] = useState("");
  const mounted = useRef(true),
    timer = useRef(),
    visit = useRef(null);
  const refresh = useCallback(async (initial = false) => {
    // Share the bootstrap request across React's development-mode double mount.
    if (initial && !visit.current) {
      let workspaceKey;
      try {
        workspaceKey = localStorage.getItem("campus.workspace");
      } catch {}
      visit.current = api
        .get("/auth")
        .then(() => api.post("/auth", { action: "visit", workspaceKey }))
        .then((response) => {
          const key = response.headers["x-workspace-key"];
          if (key) {
            try {
              localStorage.setItem("campus.workspace", key);
            } catch {}
          }
          return response;
        })
        .catch((error) => {
          visit.current = null;
          throw error;
        });
    }
    const { data } = await (initial ? visit.current : api.get("/workspace"));
    if (mounted.current) {
      setData(data);
      setError("");
    }
    return data;
  }, []);
  useEffect(() => {
    mounted.current = true;
    refresh(true).catch((e) => setError(e.message));
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") refresh().catch(() => {});
    }, 20000);
    return () => {
      mounted.current = false;
      clearInterval(interval);
      clearTimeout(timer.current);
    };
  }, [refresh]);
  const say = useCallback((message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 4200);
  }, []);
  const mutate = useCallback(
    async (path, body, method = "post", message = "") => {
      const { data } = await api.request({ url: path, method, data: body });
      await refresh();
      if (message) say(message);
      return data;
    },
    [refresh, say],
  );
  return (
    <Context.Provider
      value={{
        data,
        user: data?.user,
        refresh,
        mutate,
        say,
        toast,
        error,
        retry: () => refresh(true).catch((e) => setError(e.message)),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useWorkspace = () => useContext(Context);
