import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import { createApp } from "../app.js";

test("session rotation works without cookies when serverless JSON bypasses Express send()", async () => {
  const host = express();
  host.use((req, res, next) => {
    res.json = function (value) {
      this.setHeader("Content-Type", "application/json");
      this.end(JSON.stringify(value));
      return this;
    };
    next();
  });
  host.use(createApp());
  const first = await request(host).get("/api/workspace?demo=1").expect(200);
  const previous = first.headers["x-session-token"];
  assert.ok(previous);
  const login = await request(host)
    .post("/api/auth")
    .set("Authorization", "Bearer " + previous)
    .send({
      action: "login",
      email: "admin@campussync.test",
      password: "CampusDemo26!",
    })
    .expect(201);
  const active = login.headers["x-session-token"];
  assert.ok(active);
  assert.notEqual(previous, active);
  const admin = await request(host)
    .get("/api/admin")
    .set("Authorization", "Bearer " + active)
    .expect(200);
  assert.equal(admin.body.counts.students, 8);
  await request(host)
    .get("/api/admin")
    .set("Authorization", "Bearer " + previous)
    .expect(401);
});

test("a published alias can start a visit when its proxy forwards an internal host", async () => {
  const app = createApp({ hosted: true });
  const visit = await request(app)
    .post("/api/auth")
    .set("Host", "campus.example.edu")
    .set("X-Forwarded-Host", "worker.internal")
    .set("Origin", "https://campus.example.edu")
    .send({ action: "visit" })
    .expect(201);
  assert.equal(visit.body.user, null);
});

test("a fresh device can sign in through a rewritten host without ambient cookies", async () => {
  const app = createApp({ hosted: true });
  const transport = await request(app).get("/api/auth").expect(200);
  assert.deepEqual(transport.body, { ok: true });
  const token = transport.headers["x-session-token"];
  assert.ok(token);
  const visit = await request(app)
    .post("/api/auth")
    .set("Host", "worker.internal")
    .set("Origin", "https://campus-preview.example.edu")
    .set("Authorization", `Bearer ${token}`)
    .send({ action: "visit" })
    .expect(201);
  assert.equal(visit.body.user, null);
  const login = await request(app)
    .post("/api/auth")
    .set("Host", "worker.internal")
    .set("Origin", "https://campus-preview.example.edu")
    .set("Authorization", `Bearer ${visit.headers["x-session-token"]}`)
    .send({ action: "demo" })
    .expect(201);
  assert.equal(login.body.user.name, "Arif Rahman");
  await request(app)
    .post("/api/auth")
    .set("Host", "worker.internal")
    .set("Origin", "https://unrelated.example")
    .set("Sec-Fetch-Site", "cross-site")
    .set("Cookie", login.headers["set-cookie"][0].split(";")[0])
    .send({ action: "logout" })
    .expect(403);
  await request(app)
    .post("/api/auth")
    .set("Host", "worker.internal")
    .set("Origin", "https://unrelated.example")
    .set("Authorization", "Bearer s:invalid-signature")
    .send({ action: "visit" })
    .expect(403);
  await request(app).get("/api/source").expect(404);
});
