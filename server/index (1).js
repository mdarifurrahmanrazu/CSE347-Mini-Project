import { Router } from "express";
import { noteImages } from "../middleware/upload.js";
import { currentUser, requireAccess } from "../middleware/access.js";
import { auth } from "../controllers/auth.js";
import { notes } from "../controllers/notes.js";
import { community } from "../controllers/community.js";
import { finance } from "../controllers/finance.js";
import { admin } from "../controllers/admin.js";
import { profile } from "../controllers/profile.js";
import { workspace } from "../services/workspace.js";
import { fail, touchJobs } from "../services/core.js";
import { testAccounts } from "../mock-data/seed.js";
export function routes(options) {
  const router = Router();
  const handle =
    (fn, access = true) =>
    async (req, res, next) => {
      try {
        const result = await options.repository.run(
          req.session.space,
          async (d) => {
            touchJobs(d);
            const user = currentUser(d, req.session);
            requireAccess(user, access);
            return fn({
              d,
              user,
              b: req.body || {},
              req,
              media: options.media,
              verifyIdentity: options.verifyIdentity,
            });
          },
          Boolean(req.session.uid) && req.path !== "/auth",
        );
        res.locals.refreshSessionHeader();
        if (result?.binary) {
          res.type(result.type);
          if (result.filename)
            res.setHeader(
              "Content-Disposition",
              `attachment; filename="${result.filename}"`,
            );
          return res.send(result.binary);
        }
        res.status(req.method === "POST" ? 201 : 200).json(result);
      } catch (e) {
        next(e);
      }
    };
  router.get(
    "/workspace",
    handle(({ d, user }) => {
      if (!user) return { user: null, accounts: testAccounts };
      return {
        ...workspace(d, user),
        accounts: testAccounts,
        hosted: !!options.hosted,
      };
    }, false),
  );
  router.put(
    "/workspace",
    handle(({ d, user, b }) => {
      for (const n of d.notifications.filter(
        (n) => n.userId === user.id && (!b.id || n.id === b.id),
      ))
        n.read = true;
      return { ok: true };
    }),
  );
  // Read-only transport handshake: obtain the signed session header without
  // selecting an account or exposing workspace data on a new device.
  router.get("/auth", (_req, res) => res.status(200).json({ ok: true }));
  router.post("/auth", handle(auth, false));
  router.put("/profile", handle(profile));
  router.get("/notes", handle(notes));
  router.post("/notes", noteImages, handle(notes, "student"));
  router.put("/notes", handle(notes, "student"));
  router.delete("/notes", handle(notes, "student"));
  router.post("/community", handle(community, "student"));
  router.put("/community", handle(community, "student"));
  router.post("/finance", handle(finance, "student"));
  router.get("/admin", handle(admin));
  router.post("/admin", handle(admin));
  return router;
}
