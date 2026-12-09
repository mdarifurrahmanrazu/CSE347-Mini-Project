import {
  id,
  find,
  fail,
  text,
  mobile,
  number,
  balance,
  notify,
  money,
} from "../services/core.js";
import { mockBkash, confirmPayment } from "../services/payments.js";
export async function finance({ d, user: u, b, media }) {
  const op = b.action;
  if (op === "purchase") {
    const n = find(d.notes, b.noteId);
    if (n.ownerId === u.id || n.price === 0 || n.removed)
      fail("This note cannot be purchased.");
    if (!["gateway", "manual"].includes(b.method))
      fail("Select one payment method.");
    const existing = d.purchases.find(
      (p) =>
        p.noteId === n.id &&
        p.buyerId === u.id &&
        ["paid", "pending", "pending verification"].includes(p.status),
    );
    if (existing) {
      if (existing.method === "gateway" && existing.status === "pending")
        return { id: existing.id, status: existing.status };
      fail("You already own this note or a verification is pending.", 409);
    }
    const p = {
      id: id("purchase"),
      noteId: n.id,
      buyerId: u.id,
      ownerId: n.ownerId,
      method: b.method,
      amount: n.price,
      percent: d.settings.providerPercent,
      status: "pending",
      createdAt: Date.now(),
      share: 0,
      fee: 0,
      trx: id("SIM").slice(0, 16).toUpperCase(),
      pdfStatus: "Locked",
    };
    if (b.method === "manual") {
      const trx = text(b.trx, "Demo TrxID", 24, 6).toUpperCase();
      if (!/^[A-Z0-9]+$/.test(trx))
        fail("Use 6–24 letters and numbers for the demo TrxID.");
      if (d.purchases.some((p) => p.trx === trx))
        fail("This TrxID has already been submitted.", 409);
      p.trx = trx;
      p.sender = mobile(b.sender);
      p.status = "pending verification";
      for (const a of d.users.filter((x) => x.role === "admin"))
        notify(
          d,
          a.id,
          "Manual verification needed",
          `Check simulated transaction ${trx}.`,
          "/admin/finance",
        );
    } else p.order = mockBkash.start(p);
    d.purchases.unshift(p);
    return { id: p.id, status: p.status };
  }
  if (op === "complete") {
    const p = find(d.purchases, b.id, "Purchase");
    if (p.buyerId !== u.id || p.method !== "gateway")
      fail("Not your gateway transaction.", 403);
    if (p.status === "paid") return { ok: true };
    if (p.status !== "pending" || Date.now() - p.createdAt > 900000)
      fail("This checkout has expired or finished.");
    if (!["success", "fail", "cancel"].includes(b.outcome))
      fail("Select a simulation outcome.");
    const verification = mockBkash.verify(p.order, b.outcome);
    if (
      verification.status === "verified" &&
      verification.orderId === p.id &&
      verification.amount === p.amount &&
      verification.currency === "BDT"
    )
      await confirmPayment(d, p, media);
    else p.status = verification.status;
    return { status: p.status };
  }
  if (op === "withdraw") {
    if (!u.mobile)
      fail(
        "Add a mobile number in My Profile before requesting a simulated withdrawal.",
      );
    const amount = money(
      number(
        b.amount,
        "Withdrawal",
        d.settings.minWithdrawal,
        Math.max(d.settings.minWithdrawal, balance(d, u.id)),
      ),
    );
    if (amount > balance(d, u.id)) fail("Insufficient available balance.");
    d.withdrawals.unshift({
      id: id("withdraw"),
      ownerId: u.id,
      amount,
      mobile: u.mobile,
      status: "requested",
      createdAt: Date.now(),
    });
    for (const a of d.users.filter((x) => x.role === "admin"))
      notify(
        d,
        a.id,
        "Withdrawal requested",
        `BDT ${amount} requested by ${u.name}.`,
        "/admin/finance",
      );
    return { ok: true };
  }
  if (op === "refund") {
    const p = find(d.purchases, b.id, "Purchase");
    if (p.buyerId !== u.id || p.status !== "paid")
      fail("Only the verified buyer can request a refund.", 403);
    if (Date.now() - p.paidAt > 86400000)
      fail("The 24-hour refund window has ended.");
    if (d.refunds.some((r) => r.purchaseId === p.id && r.status !== "rejected"))
      fail("A refund request already exists.");
    if (!["Misdescribed note", "PDF delayed"].includes(b.category))
      fail("Select a refund reason.");
    if (
      b.category === "PDF delayed" &&
      (Date.now() - p.paidAt < 1200000 || p.pdfStatus === "Ready")
    )
      fail("PDF-delay refunds require a delay longer than 20 minutes.");
    d.refunds.unshift({
      id: id("refund"),
      ownerId: u.id,
      purchaseId: p.id,
      amount: p.amount,
      category: b.category,
      reason: text(b.reason, "Explanation", 600, 5),
      status: "pending",
      createdAt: Date.now(),
    });
    for (const a of d.users.filter((x) => x.role === "admin"))
      notify(
        d,
        a.id,
        "Refund requested",
        "A simulated purchase refund needs review.",
        "/admin/finance",
      );
    return { ok: true };
  }
  fail("Unknown finance action.");
}
