import { fail } from "../services/core.js";
export function currentUser(store, session) {
  return store.users.find(
    (user) =>
      user.id === session.uid &&
      user.active &&
      (user.verified || user.emailOnly) &&
      !user.marketAuthor &&
      user.epoch === (session.epoch || 0),
  );
}
export function requireAccess(user, scope) {
  if (!scope) return;
  if (!user) fail("Your session has ended. Please sign in.", 401);
  if (scope === "student" && user.role !== "student")
    fail("This action is available to student accounts only.", 403);
}
