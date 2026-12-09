import bcrypt from "bcryptjs";
import {
  staff,
  text,
  number,
  find,
  fail,
  id,
  password,
  audit,
  notify,
  cleanProfile,
  balance,
  touchJobs,
} from "../services/core.js";
import { confirmPayment } from "../services/payments.js";
import { preparePurchasePDF } from "../services/documents.js";
export async function admin({ d, user: u, b, req, media }) {
  staff(u);
  touchJobs(d);
  if (req.method === "GET") {
    const finance = u.role === "admin";
    return {
      users: d.users
        .filter((x) => !x.marketAuthor)
        .map((x) => ({
          ...cleanProfile(x),
          email: x.email,
          active: x.active,
          verified: x.verified,
        })),
      reports: d.reports.map((r) => ({
        ...r,
        target:
          (r.targetType === "note"
            ? d.notes
            : r.targetType === "review"
              ? d.reviews
              : d.posts
          ).find((x) => x.id === r.targetId)?.title ||
          d.reviews.find((x) => x.id === r.targetId)?.comment ||
          r.targetType,
      })),
      audit: d.audit,
      settings: d.settings,
      purchases: finance ? d.purchases : [],
      withdrawals: finance ? d.withdrawals : [],
      refunds: finance ? d.refunds : [],
      books: d.posts.filter((p) => p.kind === "book"),
      counts: {
        notes: d.notes.filter((n) => !n.removed).length,
        students: d.users.filter((x) => x.role === "student" && !x.marketAuthor)
          .length,
        posts: d.posts.length,
        reports: d.reports.filter((r) => r.status === "pending").length,
      },
    };
  }
  if (b.action === "user") {
    const target = find(d.users, b.id);
    if (
      (target.role !== "student" && u.role !== "admin") ||
      target.marketAuthor ||
      target.role === "admin" ||
      target.id === u.id
    )
      fail("This account is protected.", 403);
    target.active = !target.active;
    target.epoch++;
    audit(
      d,
      u,
      target.active ? "Reactivated account" : "Suspended account",
      target.name,
    );
    return { ok: true };
  }
  if (b.action === "moderate") {
    const r = find(d.reports, b.id);
    if (r.status !== "pending" || !["remove", "dismiss"].includes(b.decision))
      fail("This report has already been decided.");
    r.status = b.decision === "remove" ? "removed" : "dismissed";
    if (b.decision === "remove") {
      const target = find(
        r.targetType === "note"
          ? d.notes
          : r.targetType === "review"
            ? d.reviews
            : d.posts,
        r.targetId,
      );
      target.removed = true;
      notify(
        d,
        target.ownerId || target.buyerId,
        "Content removed",
        `A moderator removed your ${r.targetType}: ${r.reason}.`,
        "/activity",
      );
    }
    notify(
      d,
      r.ownerId,
      "Report reviewed",
      `Your report was ${r.status}.`,
      "/activity",
    );
    audit(d, u, `Report ${r.status}`, r.targetId);
    return { ok: true };
  }
  staff(u, true);
  if (b.action === "moderator") {
    const email = text(b.email, "Staff email", 120).toLowerCase();
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      d.users.some((x) => x.email === email)
    )
      fail("Enter a unique, valid staff email.");
    d.users.push({
      id: id("mod"),
      name: text(b.name, "Name", 65, 2),
      email,
      role: "moderator",
      passwordHash: await bcrypt.hash(password(b.password), 10),
      verified: true,
      active: true,
      epoch: 0,
      department: "Administration",
      semester: d.settings.semester,
      avatar: "",
      createdAt: Date.now(),
    });
    audit(d, u, "Created moderator", email);
    return { ok: true };
  }
  if (b.action === "settings") {
    const minPrice = number(b.minPrice, "Minimum price", 1, 10000),
      maxPrice = number(b.maxPrice, "Maximum price", minPrice, 100000);
    Object.assign(d.settings, {
      minPrice,
      maxPrice,
      providerPercent: number(b.providerPercent, "Provider share", 1, 99),
      minWithdrawal: number(b.minWithdrawal, "Minimum withdrawal", 1, 100000),
      contentRules: text(b.contentRules, "Content policy", 600),
    });
    audit(d, u, "Updated platform settings", "Platform");
    return { ok: true };
  }
  if (b.action === "verify") {
    const p = find(d.purchases, b.id);
    if (p.method !== "manual" || p.status !== "pending verification")
      fail("No pending manual verification.");
    if (b.decision === "approve") await confirmPayment(d, p, media);
    else if (b.decision === "reject") {
      p.status = "rejected";
      p.reason = text(b.reason, "Rejection reason", 400, 3);
      notify(d, p.buyerId, "Payment not verified", p.reason, "/library");
    } else fail("Invalid decision.");
    audit(d, u, `Manual payment ${b.decision}`, p.trx);
    return { ok: true };
  }
  if (b.action === "refund") {
    const r = find(d.refunds, b.id);
    if (r.status !== "pending" || !["approve", "reject"].includes(b.decision))
      fail("Invalid refund decision.");
    r.status = b.decision === "approve" ? "approved" : "rejected";
    if (r.status === "approved") {
      const p = find(d.purchases, r.purchaseId);
      p.status = "refunded";
      p.pdfStatus = "Locked";
      p.reversal = { share: -p.share, fee: -p.fee, at: Date.now() };
      notify(
        d,
        p.ownerId,
        "Sale reversed",
        "A refund reversed the original provider share.",
        "/earnings",
      );
    }
    notify(
      d,
      r.ownerId,
      `Refund ${r.status}`,
      `Simulated refund of BDT ${r.amount}.`,
      "/library",
    );
    audit(d, u, `Refund ${r.status}`, r.id);
    return { ok: true };
  }
  if (b.action === "withdrawal") {
    const w = find(d.withdrawals, b.id);
    const transitions = {
      requested: ["approved", "rejected"],
      approved: ["paid", "rejected"],
    };
    if (!transitions[w.status]?.includes(b.decision))
      fail("Invalid withdrawal transition.");
    if (b.decision !== "rejected" && balance(d, w.ownerId) < 0)
      fail(
        "The provider balance has changed. Reject this request and ask for a new one.",
      );
    w.status = b.decision;
    notify(
      d,
      w.ownerId,
      `Withdrawal ${w.status}`,
      `BDT ${w.amount} · simulation only.`,
      "/earnings",
    );
    audit(d, u, `Withdrawal ${w.status}`, w.id);
    return { ok: true };
  }
  if (b.action === "release") {
    const p = find(d.purchases, b.id);
    if (p.status !== "paid")
      fail("Only a verified purchase can receive a PDF.");
    await preparePurchasePDF(p, find(d.notes, p.noteId), media);
    p.pdfStatus = "Ready";
    p.readyAt = Date.now();
    notify(
      d,
      p.buyerId,
      "PDF released",
      "Your verified PDF can be downloaded from your library.",
      "/library",
    );
    audit(d, u, "Released PDF", p.id);
    return { ok: true };
  }
  fail("Unknown administrator action.");
}
