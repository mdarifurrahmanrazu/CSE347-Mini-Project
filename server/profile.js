import bcrypt from "bcryptjs";
import { text, mobile, password, fail, notify } from "../services/core.js";
import { issueCode } from "../services/verification.js";
export async function profile({ d, user: u, b }) {
  if (b.action === "password") {
    if (u.emailOnly) fail("Email-only student access does not use a password.");
    if (!(await bcrypt.compare(String(b.current || ""), u.passwordHash)))
      fail("Current password is incorrect.");
    u.passwordHash = await bcrypt.hash(password(b.password), 10);
    u.epoch++;
    notify(
      d,
      u.id,
      "Password changed",
      "Your password was updated. Sign in again.",
      "/profile",
    );
    return { ok: true };
  }
  if (b.action === "mobile")
    return issueCode(d, u, "mobile", { newMobile: mobile(b.mobile) });
  Object.assign(u, {
    name: text(b.name, "Full name", 65, 2),
    department: text(b.department, "Department", 16),
    semester: text(b.semester, "Semester", 32),
    skills: text(b.skills || "", "Skills", 180, 0),
    interests: text(b.interests || "", "Interests", 240, 0),
    bio: text(b.bio || "", "Bio", 500, 0),
  });
  return { ok: true };
}
