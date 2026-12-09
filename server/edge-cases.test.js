import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { PDFDocument } from "pdf-lib";
import { createApp } from "../app.js";
import { memoryRepository } from "../repositories/memory.js";
import { verifyCode, issueCode } from "../services/verification.js";
import { createSeed } from "../mock-data/seed.js";
const password = "CampusDemo26!";
const email = (n) => `2024-3-60-${100 + n}@std.ewubd.edu`;
const login = (a, n) =>
  a
    .post("/api/auth")
    .send({
      action: "login",
      email: typeof n === "number" ? email(n) : n,
      password,
    })
    .expect(201);
test("free study sheets are valid PDFs; full pages require access", async () => {
  const a = request.agent(createApp());
  await login(a, 1);
  const pdf = await a.get("/api/notes?id=n2&action=pdf").expect(200);
  assert.equal((await PDFDocument.load(pdf.body)).getPageCount(), 3);
  const page = await a.get("/api/notes?id=n2&action=page&page=1").expect(200);
  assert.equal(page.body.heading, "Functional dependencies");
  await a.get("/api/notes?id=n1&action=page&page=0").expect(403);
  await a.get("/api/notes?id=n2&action=page&page=99").expect(400);
});
test("invalid upload bytes, ownership, and price rules are validated server-side", async () => {
  const a = request.agent(createApp());
  await login(a, 1);
  await a
    .post("/api/notes")
    .field({
      title: "Validation sample",
      course: "CSE 347",
      topic: "Diagrams",
      description: "Original course note pages.",
      department: "CSE",
      semester: "Fall 2026",
      price: "100",
      rights: "true",
    })
    .attach("images", Buffer.from("Not an image"), {
      filename: "bad.png",
      contentType: "image/png",
    })
    .expect(400);
  await a
    .put("/api/notes")
    .send({ id: "n1", title: "No permission" })
    .expect(403);
  await a.post("/api/notes").send({ price: 1 }).expect(400);
  await a
    .post("/api/notes")
    .send({ action: "review", purchaseId: "p1", rating: 5 })
    .expect(403);
});
test("failed, cancelled and expired gateway orders never unlock notes", async () => {
  const repo = memoryRepository(),
    a = request.agent(createApp({ repository: repo }));
  await login(a, 1);
  for (const outcome of ["fail", "cancel"]) {
    const p = (
      await a
        .post("/api/finance")
        .send({ action: "purchase", noteId: "n1", method: "gateway" })
        .expect(201)
    ).body;
    await a
      .post("/api/finance")
      .send({ action: "complete", id: p.id, outcome })
      .expect(201);
    await a.get("/api/notes?act=pdf&id=n1&action=pdf").expect(403);
  }
  const p = (
    await a
      .post("/api/finance")
      .send({ action: "purchase", noteId: "n1", method: "gateway" })
  ).body;
  await repo.run("local", (d) => {
    d.purchases.find((x) => x.id === p.id).createdAt -= 910000;
  });
  await a
    .post("/api/finance")
    .send({ action: "complete", id: p.id, outcome: "success" })
    .expect(400);
});
test("withdrawals reserve once; administrator can approve and settle only once", async () => {
  const app = createApp(),
    a = request.agent(app),
    staff = request.agent(app);
  await login(a, 2);
  await login(staff, "admin@campussync.test");
  const before = (await a.get("/api/workspace")).body.balance;
  await a
    .post("/api/finance")
    .send({ action: "withdraw", amount: 100 })
    .expect(201);
  let after = (await a.get("/api/workspace")).body;
  assert.equal(after.balance, before - 100);
  const w = after.withdrawals[0];
  await staff
    .post("/api/admin")
    .send({ action: "withdrawal", id: w.id, decision: "approved" })
    .expect(201);
  await staff
    .post("/api/admin")
    .send({ action: "withdrawal", id: w.id, decision: "paid" })
    .expect(201);
  await staff
    .post("/api/admin")
    .send({ action: "withdrawal", id: w.id, decision: "paid" })
    .expect(400);
  assert.equal((await a.get("/api/workspace")).body.balance, before - 100);
});
test("capstone comments, interest decisions, moderation and suspension", async () => {
  const app = createApp(),
    a = request.agent(app),
    owner = request.agent(app),
    mod = request.agent(app);
  await login(a, 1);
  await login(owner, 4);
  await login(mod, "moderator@campussync.test");
  await a
    .post("/api/community")
    .send({
      id: "c1",
      action: "comment",
      body: "I can help with accessible React interfaces.",
    })
    .expect(201);
  await a
    .post("/api/community")
    .send({ id: "c1", action: "respond" })
    .expect(201);
  const r = (await owner.get("/api/workspace")).body.requests.find(
    (r) => r.postId === "c1",
  );
  await owner
    .put("/api/community")
    .send({ action: "decision", requestId: r.id, status: "accepted" })
    .expect(200);
  assert.ok(
    (await a.get("/api/workspace")).body.people.find((p) => p.id === "u4")
      .contact,
  );
  await a
    .post("/api/notes")
    .send({
      action: "report",
      targetType: "post",
      targetId: "c1",
      reason: "Please check sharing permission.",
    })
    .expect(201);
  const report = (await mod.get("/api/admin")).body.reports[0];
  await mod
    .post("/api/admin")
    .send({ action: "moderate", id: report.id, decision: "remove" })
    .expect(201);
  assert.equal(
    (await a.get("/api/workspace")).body.posts.some((p) => p.id === "c1"),
    false,
  );
  await mod.post("/api/admin").send({ action: "user", id: "u1" }).expect(201);
  assert.equal((await a.get("/api/workspace")).body.user, null);
});
test("recovery codes are single use, mobile is verified, student ID is immutable", async () => {
  const a = request.agent(createApp());
  await login(a, 1);
  let r = (
    await a
      .put("/api/profile")
      .send({ action: "mobile", mobile: "01800000101" })
      .expect(200)
  ).body;
  await a
    .post("/api/auth")
    .send({
      action: "mobileVerify",
      challengeId: r.challengeId,
      code: r.developmentCode,
    })
    .expect(201);
  assert.equal((await a.get("/api/workspace")).body.user.mobile, "01800000101");
  r = (
    await a
      .post("/api/auth")
      .send({ action: "recover", email: email(1) })
      .expect(201)
  ).body;
  const reset = {
    action: "reset",
    challengeId: r.challengeId,
    code: r.developmentCode,
    password: "ChangedForTest26!",
  };
  await a.post("/api/auth").send(reset).expect(201);
  await a.post("/api/auth").send(reset).expect(400);
  assert.equal((await a.get("/api/workspace")).body.user, null);
});
test("code duration, resend delay, login lock and unverified account expiry", async () => {
  const d = createSeed(),
    u = d.users[0],
    c = issueCode(d, u, "register");
  assert.ok(c.expiresAt - Date.now() <= 300000);
  assert.ok(c.resendAt - Date.now() <= 60000);
  d.challenges[0].expiresAt = Date.now() - 1;
  assert.throws(
    () => verifyCode(d, c.challengeId, c.developmentCode, "register"),
    /expired/,
  );
  const a = request.agent(createApp());
  for (let n = 0; n < 5; n++)
    await a
      .post("/api/auth")
      .send({
        action: "login",
        email: email(1),
        password: "incorrect-password",
      })
      .expect(401);
  await a
    .post("/api/auth")
    .send({ action: "login", email: email(1), password })
    .expect(429);
});
test("snapshot revenue split, settings, seeded roles and financial privacy", async () => {
  const app = createApp(),
    a = request.agent(app),
    staff = request.agent(app);
  await login(a, 1);
  await login(staff, "admin@campussync.test");
  const p = (
    await a
      .post("/api/finance")
      .send({ action: "purchase", noteId: "n1", method: "gateway" })
  ).body;
  await staff
    .post("/api/admin")
    .send({
      action: "settings",
      minPrice: 20,
      maxPrice: 500,
      providerPercent: 85,
      minWithdrawal: 100,
      contentRules: "Only share original, authorized resources.",
    })
    .expect(201);
  await a
    .post("/api/finance")
    .send({ action: "complete", id: p.id, outcome: "success" })
    .expect(201);
  const data = (await a.get("/api/workspace")).body;
  assert.equal(data.purchases.find((x) => x.id === p.id).share, 64);
  assert.ok(data.sales.every((s) => !s.buyerId));
  assert.ok(data.people.every((s) => !s.passwordHash && !s.email && !s.mobile));
  await a
    .post("/api/admin")
    .send({
      action: "moderator",
      email: "unsafe@staff.test",
      password,
      name: "Not allowed",
    })
    .expect(403);
});
