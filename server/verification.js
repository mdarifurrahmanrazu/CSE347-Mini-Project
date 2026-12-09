import { newCode, checksum, id, fail } from "./core.js";
export function issueCode(d, u, purpose, extra = {}) {
  const now = Date.now();
  const last = d.challenges.find(
    (c) => c.userId === u.id && c.purpose === purpose && !c.used,
  );
  if (last?.lockedUntil > now)
    fail("Too many attempts. Try again in 15 minutes.", 429);
  if (last && now - last.createdAt < 60000)
    fail(
      `Please wait ${Math.ceil((60000 - now + last.createdAt) / 1000)} seconds before resending.`,
      429,
    );
  if (last) last.used = true;
  const code = newCode();
  const c = {
    id: id("challenge"),
    userId: u.id,
    purpose,
    hash: checksum(code),
    createdAt: now,
    expiresAt: now + (purpose === "recovery" ? 900000 : 300000),
    tries: 0,
    used: false,
    ...extra,
  };
  d.challenges.push(c);
  return {
    challengeId: c.id,
    developmentCode: code,
    expiresAt: c.expiresAt,
    resendAt: now + 60000,
    delivery: "Development inbox — no email was sent.",
  };
}
export function verifyCode(d, key, code, purpose) {
  const c = d.challenges.find(
    (x) => x.id === key && x.purpose === purpose && !x.used,
  );
  if (!c || c.expiresAt < Date.now())
    fail("This code expired. Request a new one.");
  if (c.lockedUntil > Date.now())
    fail("Verification is locked for 15 minutes.", 429);
  if (checksum(String(code)) !== c.hash) {
    c.tries++;
    if (c.tries >= 5) c.lockedUntil = Date.now() + 900000;
    fail(
      c.tries >= 5
        ? "Five incorrect attempts. Verification is locked for 15 minutes."
        : `Incorrect code. ${5 - c.tries} attempts remaining.`,
      400,
      true,
    );
  }
  c.used = true;
  return c;
}
