import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { PDFDocument } from "pdf-lib";
import { createApp } from "../app.js";

async function student(agent, email) {
  return (
    await agent.post("/api/auth").send({ action: "email", email }).expect(201)
  ).body.user;
}
async function original() {
  const pdf = await PDFDocument.create();
  pdf.addPage([420, 595]).drawText("Campus notes: introduction");
  pdf.addPage([420, 595]).drawText("Worked example: page two");
  return Buffer.from(await pdf.save());
}
const fields = (price) => ({
  title: "Academic PDF resource",
  course: "CSE 347",
  topic: "Modelling",
  description: "Original lecture handout with a worked example.",
  department: "CSE",
  semester: "Fall 2026",
  price: String(price),
  rights: "true",
});
const upload = (agent, bytes, price) =>
  agent
    .post("/api/notes")
    .field(fields(price))
    .attach("pdf", bytes, {
      filename: "lecture.pdf",
      contentType: "application/pdf",
    });

test("each visit is anonymous until an explicit demo or university-email choice", async () => {
  const app = createApp();
  const first = request.agent(app),
    other = request.agent(app);
  assert.equal(
    (await first.get("/api/workspace?demo=1").expect(200)).body.user,
    null,
  );
  const entry = await first
    .post("/api/auth")
    .send({ action: "visit" })
    .expect(201);
  assert.equal(entry.body.user, null);
  const key = entry.headers["x-workspace-key"];
  assert.ok(key);
  assert.equal(
    (await first.post("/api/auth").send({ action: "demo" }).expect(201)).body
      .user.name,
    "Arif Rahman",
  );
  const fresh = await first
    .post("/api/auth")
    .send({ action: "visit", workspaceKey: key })
    .expect(201);
  assert.equal(fresh.body.user, null);
  await first.get("/api/notes?id=n2&action=pdf").expect(401);
  for (const email of [
    "me@gmail.com",
    "a@std.ewubd.edu.other",
    "@std.ewubd.edu",
    "a..b@std.ewubd.edu",
  ])
    await first.post("/api/auth").send({ action: "email", email }).expect(400);
  const owner = await student(first, "Lecture.Owner@STD.EWUBD.EDU");
  assert.equal(owner.email, "lecture.owner@std.ewubd.edu");
  assert.equal(owner.role, "student");
  assert.equal(owner.emailOnly, true);
  await first
    .post("/api/auth")
    .send({ action: "visit", workspaceKey: key })
    .expect(201);
  assert.equal((await student(first, owner.email)).id, owner.id);
  assert.notEqual((await student(other, owner.email)).id, owner.id);
  await other.get("/api/admin").expect(403);
  const protectedEmail = await student(other, "2024-3-60-101@std.ewubd.edu");
  assert.notEqual(protectedEmail.id, "u1");
});

test("students can publish a real PDF; free downloads retain every original byte", async () => {
  const app = createApp(),
    owner = request.agent(app),
    reader = request.agent(app);
  await student(owner, "publisher@std.ewubd.edu");
  await student(reader, "reader@std.ewubd.edu");
  const bytes = await original(),
    n = (await upload(owner, bytes, 0).expect(201)).body;
  const info = (await reader.get("/api/workspace")).body.notes.find(
    (x) => x.id === n.id,
  );
  assert.equal(info.hasPdf, true);
  assert.equal(info.pages, 2);
  assert.equal(info.price, 0);
  assert.ok(!("sourcePdfKey" in info));
  const file = await reader
    .get(`/api/notes?id=${n.id}&action=pdf`)
    .expect(200)
    .expect("Content-Type", /application\/pdf/);
  assert.deepEqual(file.body, bytes);
  const page = await reader
    .get(`/api/notes?id=${n.id}&action=page&page=1`)
    .expect(200);
  assert.equal((await PDFDocument.load(page.body)).getPageCount(), 1);
  await reader.delete("/api/notes").send({ id: n.id }).expect(403);
  await upload(owner, Buffer.from("This is not a PDF"), 0).expect(400);
  await upload(owner, Buffer.alloc(3500100), 0).expect(400);
  await owner
    .post("/api/notes")
    .field(fields(0))
    .attach("pdf", bytes, "first.pdf")
    .attach("images", Buffer.from([0, 1, 2]), "page.png")
    .expect(400);
});

test("uploaded paid PDFs require a verified purchase and stay private across students", async () => {
  const app = createApp(),
    owner = request.agent(app),
    buyer = request.agent(app),
    other = request.agent(app);
  await student(owner, "provider@std.ewubd.edu");
  await student(buyer, "buyer@std.ewubd.edu");
  await student(other, "buyer@std.ewubd.edu");
  const bytes = await original(),
    n = (await upload(owner, bytes, 100).expect(201)).body;
  const file = `/api/notes?id=${n.id}&action=pdf`;
  await buyer.get(file).expect(403);
  await buyer.get(`/api/notes?id=${n.id}&action=page&page=0`).expect(403);
  const purchase = (
    await buyer
      .post("/api/finance")
      .send({ action: "purchase", method: "gateway", noteId: n.id, amount: 0 })
      .expect(201)
  ).body;
  await buyer.get(file).expect(403);
  await buyer
    .post("/api/finance")
    .send({ action: "complete", id: purchase.id, outcome: "success" })
    .expect(201);
  await new Promise((r) => setTimeout(r, 3600));
  assert.deepEqual((await buyer.get(file).expect(200)).body, bytes);
  await other.get(file).expect(403);
  await owner.delete("/api/notes").send({ id: n.id }).expect(200);
  assert.deepEqual((await buyer.get(file).expect(200)).body, bytes);
});
