import { randomUUID, randomInt, createHash } from "node:crypto";
export const id = (prefix) => `${prefix}_${randomUUID()}`;
export function fail(message, status = 400, commit = false) {
  const e = new Error(message);
  e.status = status;
  e.commit = commit;
  throw e;
}
export function text(v, label = "Value", max = 180, min = 1) {
  if (typeof v !== "string" || v.trim().length < min || v.trim().length > max)
    fail(`${label} must contain ${min}–${max} characters.`);
  return v.trim();
}
export function number(v, label, min, max) {
  const n = Number(v);
  if (v === "" || !Number.isFinite(n) || n < min || n > max)
    fail(`${label} must be between ${min} and ${max}.`);
  return n;
}
export const money = (n) => Math.round(n * 100) / 100;
export function mobile(v) {
  if (!/^01[3-9]\d{8}$/.test(v || ""))
    fail("Enter an 11-digit mobile number beginning with 01.");
  return v;
}
export function password(v) {
  if (typeof v !== "string" || v.length < 8 || v.length > 72)
    fail("Use a password between 8 and 72 characters.");
  return v;
}
export function find(rows, key, label = "Item") {
  return rows.find((x) => x.id === key) || fail(`${label} was not found.`, 404);
}
export function owner(item, u) {
  if (item.ownerId !== u.id) fail("Only the owner can make this change.", 403);
}
export function staff(u, admin = false) {
  if (!u || !(admin ? ["admin"] : ["admin", "moderator"]).includes(u.role))
    fail("You do not have permission for this action.", 403);
}
export function notify(d, userId, title, message, link = "/activity") {
  d.notifications.unshift({
    id: id("nt"),
    userId,
    title,
    message,
    link,
    read: false,
    createdAt: Date.now(),
  });
}
export function activity(d, u, kind, targetId, title, course = "") {
  d.activity.unshift({
    id: id("event"),
    actorId: u.id,
    kind,
    targetId,
    title,
    course,
    createdAt: Date.now(),
  });
}
export function audit(d, u, action, subject) {
  d.audit.unshift({
    id: id("audit"),
    actor: u.name,
    action,
    subject,
    createdAt: Date.now(),
  });
}
export const checksum = (v) => createHash("sha256").update(v).digest("hex");
export const newCode = () => String(randomInt(100000, 1000000));
export const cleanProfile = (u) => ({
  id: u.id,
  name: u.name,
  avatar: u.avatar,
  department: u.department,
  semester: u.semester,
  skills: u.skills,
  interests: u.interests,
  role: u.role,
  emailOnly: !!u.emailOnly,
  bio: u.bio || "",
});
export const ownProfile = (u) => ({
  ...cleanProfile(u),
  email: u.email,
  mobile: u.mobile,
  studentId: u.studentId,
});
export const canRead = (d, u, n) =>
  n.ownerId === u.id ||
  (!n.removed && n.price === 0) ||
  d.purchases.some(
    (p) =>
      p.buyerId === u.id &&
      p.noteId === n.id &&
      p.status === "paid" &&
      p.pdfStatus === "Ready",
  );
export function balance(d, uid) {
  return money(
    [...d.purchases, ...(d.marketSales || [])]
      .filter((p) => p.ownerId === uid && p.status === "paid")
      .reduce((a, p) => a + p.share, 0) -
      d.withdrawals
        .filter((w) => w.ownerId === uid && w.status !== "rejected")
        .reduce((a, w) => a + w.amount, 0),
  );
}
export function touchJobs(d) {
  const now = Date.now();
  for (const p of d.purchases) {
    if (
      p.status === "pending" &&
      p.method === "gateway" &&
      now - p.createdAt > 900000
    )
      p.status = "expired";
    if (
      p.status === "paid" &&
      p.pdfStatus === "Processing" &&
      Number.isFinite(p.readyAt) &&
      !p.pdfError &&
      now >= p.readyAt
    ) {
      p.pdfStatus = "Ready";
      notify(
        d,
        p.buyerId,
        "Your PDF is ready",
        `${find(d.notes, p.noteId).title} is ready to download.`,
        "/library",
      );
    }
  }
  d.users = d.users.filter(
    (u) =>
      u.verified ||
      u.emailOnly ||
      u.marketAuthor ||
      now - u.createdAt < 86400000,
  );
}
