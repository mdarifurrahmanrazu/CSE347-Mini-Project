import { createClient } from "@supabase/supabase-js";
const env = import.meta.env;
if (
  env.VITE_SUPABASE_URL &&
  env.VITE_SUPABASE_ANON_KEY &&
  env.VITE_GOOGLE_CLIENT_ID &&
  env.VITE_GOOGLE_AUTH_PROXY
) {
  const auth = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);
  const finish = async (token: string) => {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionStorage.getItem("campus.session") || ""}`,
      },
      body: JSON.stringify({ action: "google", token }),
    });
    const result = await res.json();
    if (!res.ok)
      throw new Error(result.error || "University authentication failed.");
    const sid = res.headers.get("X-Session-Token");
    if (sid) sessionStorage.setItem("campus.session", sid);
  };
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  if (fragment.has("google_auth_popup"))
    void auth.auth.getSession().then(({ data }) => {
      if (data.session) window.close();
    });
  (window as Window & { campusGoogle?: () => Promise<void> }).campusGoogle =
    () =>
      new Promise((resolve, reject) => {
        const state = btoa(
          JSON.stringify({
            origin: window.location.origin,
            appName: "Campus Sync",
            supabaseUrl: env.VITE_SUPABASE_URL,
            supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY,
          }),
        );
        const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(env.VITE_GOOGLE_CLIENT_ID)}&redirect_uri=${encodeURIComponent(env.VITE_GOOGLE_AUTH_PROXY)}&response_type=code&scope=openid%20email%20profile&prompt=select_account&state=${encodeURIComponent(state)}`;
        const popup = window.open(
          url,
          "google-auth",
          /Android|iPhone|iPad/i.test(navigator.userAgent)
            ? ""
            : "width=500,height=600",
        );
        if (!popup) {
          reject(new Error("Allow popups to continue."));
          return;
        }
        const receive = async (e: MessageEvent) => {
          if (
            e.source !== popup ||
            e.origin !== new URL(env.VITE_GOOGLE_AUTH_PROXY).origin
          )
            return;
          if (e.data?.type === "google-auth-denied") {
            window.removeEventListener("message", receive);
            reject(new Error("Sign-in was cancelled."));
          }
          if (e.data?.type === "google-auth-success") {
            window.removeEventListener("message", receive);
            try {
              await auth.auth.setSession(e.data);
              await finish(e.data.access_token);
              resolve();
            } catch (err) {
              reject(err);
            }
          }
        };
        window.addEventListener("message", receive);
      });
}
