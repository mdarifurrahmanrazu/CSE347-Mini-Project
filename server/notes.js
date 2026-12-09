import {
  text,
  number,
  find,
  owner,
  activity,
  id,
  canRead,
  fail,
  notify,
} from "../services/core.js";
import {
  makePDF,
  preview,
  storeNoteFiles,
  readPdfPage,
} from "../services/documents.js";
export async function notes({ d, user: u, req, b, media }) {
  const op = b.action || req.query.action;
  const key = b.id || req.query.id;
  const n = key ? find(d.notes, key, "Note") : null;
  if (req.method === "GET") {
    if (!n) fail("Choose a note.");
    if (op === "pdf") {
      if (!canRead(d, u, n))
        fail("A verified purchase and a ready PDF are required.", 403);
      const purchased = d.purchases.find(
        (p) =>
          p.noteId === n.id &&
          p.buyerId === u.id &&
          p.status === "paid" &&
          p.pdfStatus === "Ready",
      );
      return {
        binary: purchased?.pdfKey
          ? await media.get(purchased.pdfKey)
          : await makePDF(n, media),
        type: "application/pdf",
        filename: n.title.replace(/[^a-zA-Z0-9 -]/g, "") + ".pdf",
      };
    }
    if (op === "page") {
      if (!canRead(d, u, n)) fail("Full pages require authorized access.", 403);
      const index = number(req.query.page, "Page index", 0, n.pages - 1);
      if (!Number.isInteger(index)) fail("Invalid page index.");
      if (n.sourcePdfKey)
        return {
          binary: await readPdfPage(n, index, media),
          type: "application/pdf",
        };
      if (n.images.length)
        return { binary: await media.get(n.images[index]), type: "image/jpeg" };
      const [heading, ...paragraphs] = n.material[index];
      return { heading, paragraphs };
    }
    if (op === "preview" && n.images.length && (!n.removed || canRead(d, u, n)))
      return { binary: await preview(n, media), type: "image/jpeg" };
    fail("This preview is unavailable.", 404);
  }
  if (op === "save") {
    if (!n || n.removed) fail("Note unavailable.");
    const i = d.bookmarks.findIndex(
      (s) => s.userId === u.id && s.noteId === n.id,
    );
    if (i >= 0) d.bookmarks.splice(i, 1);
    else d.bookmarks.push({ userId: u.id, noteId: n.id });
    return { ok: true };
  }
  if (op === "review") {
    const p = d.purchases.find(
      (p) => p.id === b.purchaseId && p.buyerId === u.id && p.status === "paid",
    );
    if (!p || p.ownerId === u.id)
      fail("Only verified buyers can review this note.", 403);
    const rating = number(b.rating, "Rating", 1, 5);
    if (!Number.isInteger(rating)) fail("Use a whole-number rating.");
    let r = d.reviews.find((x) => x.purchaseId === p.id);
    if (r?.removed) fail("This review was removed by a moderator.", 403);
    if (!r) {
      r = {
        id: id("review"),
        buyerId: u.id,
        noteId: p.noteId,
        purchaseId: p.id,
      };
      d.reviews.push(r);
    }
    Object.assign(r, {
      rating,
      comment: text(b.comment || " ", "Review", 600, 0),
      createdAt: Date.now(),
    });
    notify(
      d,
      p.ownerId,
      "New note review",
      `Your note received a ${rating}-star review.`,
      "/notes/" + p.noteId,
    );
    return { ok: true };
  }
  if (op === "report") {
    if (!["note", "review", "post"].includes(b.targetType))
      fail("Choose a valid content type.");
    const target = find(
      b.targetType === "note"
        ? d.notes
        : b.targetType === "review"
          ? d.reviews
          : d.posts,
      b.targetId,
    );
    if (
      d.reports.some(
        (r) =>
          r.ownerId === u.id &&
          r.targetId === target.id &&
          r.status === "pending",
      )
    )
      fail("You have already reported this item.");
    d.reports.unshift({
      id: id("report"),
      ownerId: u.id,
      targetId: target.id,
      targetType: b.targetType,
      reason: text(b.reason, "Reason", 600, 5),
      status: "pending",
      createdAt: Date.now(),
    });
    for (const mod of d.users.filter((x) => x.role !== "student"))
      notify(
        d,
        mod.id,
        "Content report received",
        `A ${b.targetType} needs review.`,
        "/admin/moderation",
      );
    if (b.targetType === "review")
      notify(
        d,
        target.buyerId,
        "Review flagged",
        "A moderator will check your review.",
      );
    return { ok: true };
  }
  if (req.method === "DELETE") {
    if (!n) fail("Choose a note.");
    owner(n, u);
    n.removed = true;
    return { ok: true };
  }
  if (req.method === "PUT" || req.method === "POST") {
    if (n) owner(n, u);
    const price = number(b.price, "Price", 0, d.settings.maxPrice);
    if (price > 0 && price < d.settings.minPrice)
      fail(`Paid notes start at BDT ${d.settings.minPrice}.`);
    const updates = {
      title: text(b.title, "Title", 100, 3),
      course: text(b.course, "Course code", 15).toUpperCase(),
      topic: text(b.topic, "Topic", 120),
      description: text(b.description, "Description", 1600, 8),
      department: text(b.department, "Department", 16),
      semester: text(b.semester, "Semester", 32),
      price,
    };
    if (n) {
      Object.assign(n, updates);
      return { id: n.id };
    }
    if (b.rights !== "true" && b.rights !== true)
      fail("Confirm that you have permission to share these notes.");
    const document = await storeNoteFiles(req.files, media);
    const note = {
      id: id("note"),
      ...updates,
      ...document,
      campusShared: true,
      ownerId: u.id,
      createdAt: Date.now(),
      removed: false,
      tone: "blue",
    };
    d.notes.unshift(note);
    activity(d, u, "note", note.id, note.title, note.course);
    return { id: note.id };
  }
  fail("Unsupported note action.");
}
