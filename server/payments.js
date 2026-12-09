import { id, money, notify, find, fail } from "./core.js";
import { preparePurchasePDF } from "./documents.js";
// Replace this adapter only after merchant approval. No external funds are moved.
export const mockBkash = {
  start(p) {
    return {
      paymentId: id("sim"),
      orderId: p.id,
      amount: p.amount,
      currency: "BDT",
      environment: "simulation",
    };
  },
  verify(order, outcome) {
    return {
      ...order,
      status:
        outcome === "success"
          ? "verified"
          : outcome === "cancel"
            ? "cancelled"
            : "failed",
    };
  },
};
export async function confirmPayment(d, p, media) {
  if (p.status === "paid") return;
  if (!["pending", "pending verification"].includes(p.status))
    fail("This transaction cannot be verified.");
  p.status = "paid";
  p.paidAt = Date.now();
  p.pdfStatus = "Processing";
  p.readyAt = Date.now() + 3500;
  p.share = money((p.amount * p.percent) / 100);
  p.fee = money(p.amount - p.share);
  const n = find(d.notes, p.noteId);
  try {
    await preparePurchasePDF(p, n, media);
  } catch {
    p.readyAt = null;
    p.pdfError = true;
    for (const staff of d.users.filter((user) => user.role === "admin"))
      notify(
        d,
        staff.id,
        "PDF preparation needs attention",
        `Regenerate ${n.title} from the verified transactions list.`,
        "/admin/finance",
      );
  }
  notify(
    d,
    p.buyerId,
    "Simulated payment verified",
    `${n.title} · BDT ${p.amount} · ${p.trx}. Preparing your PDF (about 4 seconds in this demo).`,
    "/library",
  );
  notify(
    d,
    p.ownerId,
    "Your note was purchased",
    `${n.title} earned BDT ${p.share} in simulated provider credit.`,
    "/earnings",
  );
}
