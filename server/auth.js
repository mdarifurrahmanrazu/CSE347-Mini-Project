import bcrypt from "bcryptjs";
import {
  id,
  text,
  fail,
  mobile,
  password,
  ownProfile,
  notify,
  checksum,
} from "../services/core.js";
import { issueCode, verifyCode } from "../services/verification.js";
import { testAccounts } from "../mock-data/seed.js";
const regenerate = (req) =>
  new Promise((ok, no) => {
    const space = req.session.space;
    const visitor = req.session.visitor;
    req.session.regenerate((e) => {
      if (e) return no(e);
      req.session.space = space;
      req.session.visitor = visitor;
      req.session.initialized = true;
      ok();
    });
  });
async function signIn(req, u) {
  await regenerate(req);
  req.session.uid = u.id;
  req.session.epoch = u.epoch || 0;
  return { user: ownProfile(u) };
}
export async function auth({ d, req, b, user, verifyIdentity }) {
  const op = b.action || "login";
  const email = String(b.email || "")
    .trim()
    .toLowerCase();
  let u = d.users.find(
    (x) => x.email === email && !x.emailOnly && !x.marketAuthor,
  );
  if (op === "visit") {
    await regenerate(req);
    return { user: null, accounts: testAccounts };
  }
  if (op === "demo") {
    const demo = d.users.find(
      (x) => x.id === "u1" && x.role === "student" && x.active,
    );
    if (!demo) fail("The demo account is unavailable.", 403);
    return signIn(req, demo);
  }
  if (op === "email") {
    const local = email.split("@")[0];
    if (
      !/^[a-z0-9][a-z0-9._%+-]{0,63}@std\.ewubd\.edu$/.test(email) ||
      local.includes("..") ||
      local.endsWith(".")
    )
      fail("Enter a university email ending in @std.ewubd.edu.");
    if (u && u.role !== "student")
      fail("Staff accounts require their password.", 403);
    // Email is a label, not proof of identity. Never open another person's library
    // (or an existing password account) just because its email was entered.
    const browser = checksum(req.session.visitor);
    let student = d.users.find(
      (x) => x.emailOnly && x.email === email && x.browser === browser,
    );
    if (!student) {
      const isId = /^\d{4}-[1-3]-\d{2}-\d{3}$/.test(local);
      const name = isId
        ? `Student ${local.slice(-3)}`
        : local
            .replace(/[._%+-]+/g, " ")
            .replace(/\b[a-z]/g, (c) => c.toUpperCase())
            .trim();
      student = {
        id: id("student"),
        name,
        email,
        browser,
        emailOnly: true,
        studentId: isId ? local : "",
        role: "student",
        verified: false,
        active: true,
        epoch: 0,
        department: "CSE",
        semester: d.settings.semester,
        mobile: "",
        skills: "",
        interests: "",
        bio: "",
        avatar: "",
        createdAt: Date.now(),
      };
      d.users.push(student);
    }
    if (!student.active)
      fail("This account is suspended. Contact a moderator.", 403);
    return signIn(req, student);
  }
  if (op === "info") return { accounts: testAccounts };
  if (op === "logout") {
    await regenerate(req);
    return { ok: true };
  }
  if (op === "register") {
    const studentId = text(b.studentId, "Student ID", 16);
    if (
      !/^\d{4}-[1-3]-\d{2}-\d{3}$/.test(studentId) ||
      email !== `${studentId}@std.ewubd.edu`
    )
      fail(
        "Use your university email with the matching student ID, e.g. 2024-3-60-150@std.ewubd.edu.",
      );
    if (u)
      fail(
        "This email already has an account. Sign in or recover your password.",
        409,
      );
    u = {
      id: id("student"),
      name: text(b.name, "Full name", 65, 2),
      studentId,
      email,
      mobile: mobile(b.mobile),
      department: text(b.department, "Department", 12),
      semester: text(b.semester, "Semester", 25),
      passwordHash: await bcrypt.hash(password(b.password), 10),
      role: "student",
      verified: false,
      active: true,
      epoch: 0,
      createdAt: Date.now(),
      skills: "",
      interests: "",
      avatar: "",
      bio: "",
    };
    d.users.push(u);
    return issueCode(d, u, "register");
  }
  if (op === "verify") {
    const c = verifyCode(d, b.challengeId, b.code, "register");
    u = d.users.find((x) => x.id === c.userId);
    if (!u) fail("Registration expired. Please register again.");
    u.verified = true;
    return signIn(req, u);
  }
  if (op === "resend") {
    const c = d.challenges.find((x) => x.id === b.challengeId && !x.used);
    if (!c) fail("This verification request no longer exists.");
    return issueCode(
      d,
      d.users.find((x) => x.id === c.userId),
      c.purpose,
      c.newMobile ? { newMobile: c.newMobile } : {},
    );
  }
  if (op === "recover") {
    if (!u || !u.verified || !u.active)
      fail("No active account matches this email.");
    return issueCode(d, u, "recovery");
  }
  if (op === "reset") {
    password(b.password);
    const c = verifyCode(d, b.challengeId, b.code, "recovery");
    u = d.users.find((x) => x.id === c.userId);
    u.passwordHash = await bcrypt.hash(b.password, 10);
    u.epoch = (u.epoch || 0) + 1;
    delete d.attempts[u.email];
    notify(
      d,
      u.id,
      "Password changed",
      "Your account password was reset.",
      "/profile",
    );
    return { ok: true };
  }
  if (op === "google") {
    if (!verifyIdentity)
      fail("University Google sign-in is unavailable in local mode.", 503);
    const identity = await verifyIdentity(b.token);
    u = d.users.find(
      (x) =>
        x.email === identity && x.verified && x.active && x.role === "student",
    );
    if (!u || !identity.endsWith("@std.ewubd.edu"))
      fail(
        "Sign up and verify your university email before linking a Google session.",
        403,
      );
    return signIn(req, u);
  }
  if (op === "login") {
    const attempt = d.attempts[email] || { count: 0, lockedUntil: 0 };
    if (attempt.lockedUntil > Date.now())
      fail("Sign-in is locked. Try again in 15 minutes.", 429);
    if (attempt.lockedUntil) attempt.count = 0;
    if (
      !u?.passwordHash ||
      !(await bcrypt.compare(String(b.password || ""), u.passwordHash))
    ) {
      attempt.count++;
      attempt.lockedUntil = attempt.count >= 5 ? Date.now() + 900000 : 0;
      d.attempts[email] = attempt;
      fail("Incorrect email or password.", 401, true);
    }
    if (!u.active) fail("This account is suspended. Contact a moderator.", 403);
    if (!u.verified)
      return { ...issueCode(d, u, "register"), needsVerification: true };
    delete d.attempts[email];
    return signIn(req, u);
  }
  if (op === "mobileVerify") {
    if (!user) fail("Sign in first.", 401);
    const c = verifyCode(d, b.challengeId, b.code, "mobile");
    if (c.userId !== user.id)
      fail("This request belongs to another account.", 403);
    user.mobile = c.newMobile;
    return { ok: true };
  }
  fail("Unknown authentication action.");
}
