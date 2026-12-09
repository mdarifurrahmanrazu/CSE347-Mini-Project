import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { createApp } from "../app.js";
const pass = "CampusDemo26!";
const email = (n) => `2024-3-60-${100 + n}@std.ewubd.edu`;
async function login(a, n) {
  await a
    .post("/api/auth")
    .send({
      action: "login",
      email: typeof n === "number" ? email(n) : n,
      password: pass,
    })
    .expect(201);
}
test("student access, real image PDF, simulated purchase, ownership and review", async () => {
  const app = createApp(),
    a = request.agent(app),
    b = request.agent(app);
  await a.get("/api/notes?id=n1&action=pdf").expect(401);
  await login(a, 1);
  await a.get("/api/admin").expect(403);
  await a.get("/api/notes?id=n1&action=pdf").expect(403);
  const img = await sharp({
    create: { width: 200, height: 300, channels: 3, background: "#f2ebe1" },
  })
    .png()
    .toBuffer();
  const upload = await a
    .post("/api/notes")
    .field({
      title: "Test systems notes",
      course: "CSE 347",
      topic: "System models",
      description: "A complete set of system diagrams.",
      department: "CSE",
      semester: "Fall 2026",
      price: "100",
      rights: "true",
    })
    .attach("images", img, "page1.png")
    .attach("images", img, "page2.png")
    .expect(201);
  const key = upload.body.id;
  await login(b, 2);
  const purchase = await b
    .post("/api/finance")
    .send({ action: "purchase", noteId: key, method: "gateway", amount: 1 })
    .expect(201);
  await b
    .post("/api/finance")
    .send({ action: "complete", id: purchase.body.id, outcome: "success" })
    .expect(201);
  await b
    .post("/api/finance")
    .send({ action: "complete", id: purchase.body.id, outcome: "success" })
    .expect(201);
  const space = (await b.get("/api/workspace")).body;
  assert.equal(space.purchases.filter((p) => p.noteId === key).length, 1);
  const payment = space.purchases.find((p) => p.noteId === key);
  assert.equal(payment.amount, 100);
  assert.equal(payment.share, 80);
  assert.equal(payment.fee, 20);
  await b
    .post("/api/notes")
    .send({
      action: "review",
      purchaseId: payment.id,
      rating: 5,
      comment: "Clear and useful.",
    })
    .expect(201);
  await b
    .post("/api/notes")
    .send({
      action: "review",
      purchaseId: payment.id,
      rating: 4,
      comment: "Updated review.",
    })
    .expect(201);
  await b.delete("/api/notes").send({ id: key }).expect(403);
  await a.delete("/api/notes").send({ id: key }).expect(200);
  await new Promise((r) => setTimeout(r, 3600));
  const pdf = await b.get(`/api/notes?id=${key}&action=pdf`).expect(200);
  assert.equal((await PDFDocument.load(pdf.body)).getPageCount(), 2);
});
test("verification, rate limit, five incorrect codes, recovery, wrong domain", async () => {
  const a = request.agent(createApp());
  const input = {
    action: "register",
    name: "Test Student",
    studentId: "2026-3-60-999",
    email: "2026-3-60-999@std.ewubd.edu",
    mobile: "01700000000",
    semester: "Fall 2026",
    department: "CSE",
    password: pass,
  };
  await a
    .post("/api/auth")
    .send({ ...input, email: "student@example.com" })
    .expect(400);
  const reg = (await a.post("/api/auth").send(input).expect(201)).body;
  await a
    .post("/api/auth")
    .send({ action: "resend", challengeId: reg.challengeId })
    .expect(429);
  await a
    .post("/api/auth")
    .send({
      action: "verify",
      challengeId: reg.challengeId,
      code: reg.developmentCode,
    })
    .expect(201);
  assert.equal((await a.get("/api/workspace")).body.user.role, "student");
  const rec = (
    await a
      .post("/api/auth")
      .send({ action: "recover", email: input.email })
      .expect(201)
  ).body;
  for (let i = 0; i < 5; i++)
    await a
      .post("/api/auth")
      .send({
        action: "reset",
        challengeId: rec.challengeId,
        code: "000000",
        password: pass,
      })
      .expect(400);
  await a
    .post("/api/auth")
    .send({
      action: "reset",
      challengeId: rec.challengeId,
      code: rec.developmentCode,
      password: pass,
    })
    .expect(429);
});
test("contact privacy, study responses, book lending and ordered queue", async () => {
  const app = createApp(),
    owner = request.agent(app),
    b = request.agent(app),
    c = request.agent(app);
  await login(owner, 1);
  await login(b, 2);
  await login(c, 3);
  const before = (await b.get("/api/workspace")).body;
  assert.equal(before.people.find((p) => p.id === "u1").contact, undefined);
  await b
    .post("/api/community")
    .send({ action: "respond", id: "b2" })
    .expect(201);
  await c
    .post("/api/community")
    .send({ action: "respond", id: "b2" })
    .expect(201);
  let requests = (await owner.get("/api/workspace")).body.requests;
  const r = requests.find((r) => r.senderId === "u2" && r.postId === "b2");
  await owner
    .put("/api/community")
    .send({ action: "decision", requestId: r.id, status: "accepted" })
    .expect(200);
  assert.equal(
    (await b.get("/api/workspace")).body.people.find((p) => p.id === "u1")
      .contact.email,
    email(1),
  );
  await owner
    .put("/api/community")
    .send({ action: "lend", id: "b2" })
    .expect(200);
  await owner
    .put("/api/community")
    .send({ action: "return", id: "b2" })
    .expect(200);
  requests = (await owner.get("/api/workspace")).body.requests;
  assert.equal(
    requests.find((r) => r.senderId === "u3" && r.postId === "b2").status,
    "pending",
  );
});
test("manual verification, duplicate TrxID, refund reversal and restricted finance", async () => {
  const app = createApp(),
    s = request.agent(app),
    admin = request.agent(app);
  await login(s, 1);
  await login(admin, "admin@campussync.test");
  const p = (
    await s
      .post("/api/finance")
      .send({
        action: "purchase",
        noteId: "n1",
        method: "manual",
        trx: "TESTTX123",
        sender: "01700000101",
      })
      .expect(201)
  ).body;
  await s.get("/api/notes?id=n1&action=pdf").expect(403);
  await s
    .post("/api/finance")
    .send({
      action: "purchase",
      noteId: "n3",
      method: "manual",
      trx: "TESTTX123",
      sender: "01700000101",
    })
    .expect(409);
  await admin
    .post("/api/admin")
    .send({ action: "verify", id: p.id, decision: "approve" })
    .expect(201);
  await s
    .post("/api/finance")
    .send({
      action: "refund",
      id: p.id,
      category: "Misdescribed note",
      reason: "The content differs from the description.",
    })
    .expect(201);
  const r = (await admin.get("/api/admin")).body.refunds[0];
  await admin
    .post("/api/admin")
    .send({ action: "refund", id: r.id, decision: "approve" })
    .expect(201);
  await s.get("/api/notes?id=n1&action=pdf").expect(403);
  assert.equal(
    (await s.get("/api/workspace")).body.purchases.find((x) => x.id === p.id)
      .status,
    "refunded",
  );
  await login(admin, "moderator@campussync.test");
  await admin
    .post("/api/admin")
    .send({ action: "settings", providerPercent: 90 })
    .expect(403);
});
