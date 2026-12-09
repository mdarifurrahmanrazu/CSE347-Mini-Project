import axios from "axios";
let tabSession = "";
export const api = axios.create({
  baseURL: "/api",
  timeout: 45000,
  // Same-origin cookies still work; cross-origin previews use the signed header.
  withCredentials: false,
});
api.interceptors.request.use((c) => {
  let token = tabSession;
  try {
    token = sessionStorage.getItem("campus.session") || tabSession;
  } catch {}
  if (token) c.headers.Authorization = `Bearer ${token}`;
  return c;
});
api.interceptors.response.use(
  (r) => {
    if (r.headers["x-session-token"]) {
      tabSession = r.headers["x-session-token"];
      try {
        sessionStorage.setItem("campus.session", tabSession);
      } catch {}
    }
    return r;
  },
  async (e) => {
    let message = e.response?.data?.error;
    if (e.response?.data instanceof Blob) {
      try {
        message = JSON.parse(await e.response.data.text()).error;
      } catch {}
    }
    throw new Error(
      message ||
        (e.response?.status === 413 &&
          "This upload is too large. Choose a file under 3.5 MB.") ||
        "Could not connect to the workspace. Please try again.",
    );
  },
);
export const cash = (n) =>
  `৳${Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
export const when = (t) => {
  const m = Math.max(0, Math.floor((Date.now() - t) / 60000));
  return m < 1
    ? "Just now"
    : m < 60
      ? `${m} min ago`
      : m < 1440
        ? `${Math.floor(m / 60)} hr ago`
        : `${Math.floor(m / 1440)}d ago`;
};
export const day = (t) =>
  new Date(t).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const routeFor = (k) =>
  ({ note: "/notes", study: "/study", capstone: "/capstone", book: "/books" })[
    k
  ];
export const errorMessage = (e) =>
  e?.message || "Something went wrong. Please try again.";
export async function downloadNote(note) {
  const r = await api.get("/notes", {
    params: { id: note.id, action: "pdf" },
    responseType: "blob",
  });
  const url = URL.createObjectURL(r.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = note.title + ".pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
