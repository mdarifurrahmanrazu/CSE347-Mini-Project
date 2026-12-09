import express from "express";
import session from "express-session";
import signature from "cookie-signature";
import { randomBytes, randomUUID } from "node:crypto";
import { routes } from "./routes/index.js";
import { memoryMedia, memoryRepository } from "./repositories/memory.js";
export function createApp(options = {}) {
  const app = express();
  const secret =
    options.secret ||
    process.env.SESSION_SECRET ||
    randomBytes(40).toString("hex");
  const name = "campus.sid";
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, OPTIONS",
    );
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization",
    );
    res.setHeader(
      "Access-Control-Expose-Headers",
      "X-Session-Token, X-Workspace-Key",
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (req.method === "OPTIONS") return res.status(204).end();
    const bearer = req.headers.authorization?.replace(/^Bearer /, "");
    if (bearer?.startsWith("s:"))
      req.headers.cookie = `${name}=${encodeURIComponent(bearer)}`;
    // An explicitly supplied, signed session replaces (never supplements) the
    // ambient cookie. It remains valid when a preview proxy rewrites the host.
    const explicitSession =
      bearer?.startsWith("s:") &&
      signature.unsign(bearer.slice(2), secret) !== false;
    const sameOriginFetch = req.get("Sec-Fetch-Site") === "same-origin";
    if (
      !["GET", "HEAD"].includes(req.method) &&
      req.headers.origin &&
      !explicitSession &&
      !sameOriginFetch
    ) {
      let origin;
      try {
        origin = new URL(req.headers.origin);
      } catch {
        return res.status(403).json({ error: "Invalid origin." });
      }
      const publicHosts = [
        req.get("host"),
        req.get("x-forwarded-host")?.split(",")[0],
        process.env.VERCEL_URL,
        process.env.VERCEL_PROJECT_PRODUCTION_URL,
      ]
        .filter(Boolean)
        .map((host) => host.trim().toLowerCase());
      if (
        !publicHosts.includes(origin.host) &&
        !(
          !options.hosted &&
          ["localhost", "127.0.0.1"].includes(origin.hostname)
        )
      )
        return res
          .status(403)
          .json({ error: "Cross-site requests are not permitted." });
    }
    next();
  });
  app.use(express.json({ limit: "64kb" }));
  // A new document gets its own anonymous session, not another tab's account.
  app.use((req, res, next) => {
    if (
      req.path === "/api/auth" &&
      req.body?.action === "visit" &&
      typeof req.body.workspaceKey === "string"
    ) {
      const previous = signature.unsign(
        req.body.workspaceKey,
        secret + ":workspace",
      );
      if (previous && /^[a-f0-9-]{36}$/.test(previous)) {
        req.returningVisitor = previous;
        delete req.headers.cookie;
      }
    }
    next();
  });
  app.use(
    session({
      name,
      secret,
      resave: false,
      saveUninitialized: false,
      store: options.sessionStore,
      cookie: {
        httpOnly: true,
        secure: options.hosted ? "auto" : false,
        sameSite: options.hosted ? "none" : "lax",
        maxAge: 8 * 3600000,
        partitioned: !!options.hosted,
      },
    }),
  );
  app.use((req, res, next) => {
    req.session.visitor ||=
      req.returningVisitor ||
      (options.hosted && req.session.space) ||
      randomUUID();
    if (!req.session.space)
      req.session.space = options.hosted ? req.session.visitor : "local";
    if (req.path === "/api/auth" && req.body?.action === "visit")
      res.setHeader(
        "X-Workspace-Key",
        signature.sign(req.session.visitor, secret + ":workspace"),
      );
    // Some serverless runtimes implement json() without calling Express send().
    // Set the header explicitly, and refresh it after authentication rotates the ID.
    res.locals.refreshSessionHeader = () =>
      res.setHeader(
        "X-Session-Token",
        `s:${signature.sign(req.sessionID, secret)}`,
      );
    res.locals.refreshSessionHeader();
    next();
  });
  app.use(
    "/api",
    routes({
      repository: memoryRepository(),
      media: memoryMedia(),
      ...options,
    }),
  );
  app.use((req, res) => res.status(404).json({ error: "Endpoint not found." }));
  app.use((err, req, res, next) => {
    const status = err.status || (err.name === "MulterError" ? 400 : 500);
    if (status >= 500) console.error("[Campus Sync]", err.message);
    res.status(status).json({
      error:
        status >= 500
          ? "The workspace could not complete this request. Please try again."
          : err.message,
    });
  });
  return app;
}
