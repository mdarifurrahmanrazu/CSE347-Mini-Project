import {
  id,
  text,
  find,
  owner,
  fail,
  notify,
  activity,
} from "../services/core.js";
function advanceQueue(d, p) {
  const next = d.requests
    .filter((r) => r.postId === p.id && r.status === "queued")
    .sort((a, b) => a.createdAt - b.createdAt)[0];
  if (next) {
    next.status = "pending";
    p.status = "requested";
    notify(
      d,
      next.senderId,
      "It’s your turn",
      `${p.title} is available. Your borrowing request is next for approval.`,
      "/activity",
    );
    notify(
      d,
      p.ownerId,
      "Next reader in queue",
      `Review the next request for ${p.title}.`,
      "/activity",
    );
  } else p.status = "returned";
}
export function community({ d, user: u, b, req }) {
  const op = b.action || "create";
  if (op === "create") {
    if (!["study", "capstone", "book"].includes(b.kind))
      fail("Select a workspace.");
    const p = {
      id: id(b.kind),
      ownerId: u.id,
      kind: b.kind,
      title: text(b.title, "Title", 110, 3),
      course: text(b.course, "Course code", 16).toUpperCase(),
      body: text(b.body, "Description", 2000, 8),
      department: text(b.department || u.department, "Department", 16),
      semester: text(b.semester || u.semester, "Semester", 32),
      skills: text(b.skills || "", "Skills", 180, 0),
      status: b.kind === "book" ? "available" : "open",
      createdAt: Date.now(),
      comments: [],
    };
    if (b.kind === "book")
      Object.assign(p, {
        author: text(b.author, "Author", 100),
        condition: text(b.condition, "Condition", 30),
      });
    d.posts.unshift(p);
    activity(d, u, p.kind, p.id, p.title, p.course);
    return { id: p.id };
  }
  const r = b.requestId ? find(d.requests, b.requestId, "Request") : null;
  const p = find(d.posts, r?.postId || b.id, "Post");
  if (p.removed) fail("This post is unavailable.", 404);
  if (op === "respond") {
    if (p.ownerId === u.id) fail("This is your own post.");
    if (p.status === "closed") fail("This request is closed.");
    if (
      d.requests.some(
        (r) =>
          r.postId === p.id &&
          r.senderId === u.id &&
          !["returned", "rejected", "cancelled"].includes(r.status),
      )
    )
      fail("You already responded to this post.", 409);
    const queued =
      p.kind === "book" && ["lent", "requested", "reserved"].includes(p.status);
    const r = {
      id: id("request"),
      postId: p.id,
      kind: p.kind,
      senderId: u.id,
      ownerId: p.ownerId,
      status: queued ? "queued" : "pending",
      createdAt: Date.now(),
    };
    d.requests.unshift(r);
    if (p.kind === "book" && !queued) p.status = "requested";
    notify(
      d,
      p.ownerId,
      queued ? "Book waiting queue updated" : "New collaboration request",
      `${u.name} ${queued ? "joined the waiting queue for" : "responded to"} ${p.title}.`,
      "/activity",
    );
    return { status: r.status };
  }
  if (op === "decision") {
    if (!r || r.ownerId !== u.id)
      fail("Only the post owner can decide this request.", 403);
    if (r.status !== "pending" || !["accepted", "rejected"].includes(b.status))
      fail("This request cannot be changed.");
    if (p.kind === "book" && p.status !== "requested")
      fail("This book is not awaiting a decision.");
    r.status = b.status;
    if (p.kind === "book") {
      if (r.status === "accepted") p.status = "reserved";
      else advanceQueue(d, p);
    }
    notify(
      d,
      r.senderId,
      `Request ${r.status}`,
      `Your request for ${p.title} was ${r.status}.`,
      "/activity",
    );
    return { ok: true };
  }
  if (op === "lend" || op === "return") {
    owner(p, u);
    if (p.kind !== "book") fail("Choose a book listing.");
    const loan = d.requests.find(
      (r) =>
        r.postId === p.id && r.status === (op === "lend" ? "accepted" : "lent"),
    );
    if (!loan) fail("The book is not in the required lending state.");
    loan.status = op === "lend" ? "lent" : "returned";
    p.status = loan.status;
    if (op === "return") advanceQueue(d, p);
    notify(
      d,
      loan.senderId,
      op === "lend" ? "Book handed over" : "Book returned",
      p.title,
      "/activity",
    );
    return { ok: true };
  }
  if (op === "close") {
    owner(p, u);
    if (p.kind === "book") fail("Books follow the lending workflow.");
    p.status = "closed";
    for (const r of d.requests.filter(
      (r) => r.postId === p.id && r.status === "pending",
    )) {
      r.status = "rejected";
      notify(d, r.senderId, "Request closed", p.title, "/activity");
    }
    return { ok: true };
  }
  if (op === "comment") {
    if (p.kind !== "capstone") fail("Comments belong to capstone posts.");
    p.comments.push({
      id: id("comment"),
      authorId: u.id,
      body: text(b.body, "Comment", 600),
      createdAt: Date.now(),
    });
    notify(
      d,
      p.ownerId,
      "New project comment",
      `${u.name} commented on ${p.title}.`,
      "/capstone/" + p.id,
    );
    return { ok: true };
  }
  fail("Unknown collaboration action.");
}
