import { cleanProfile, ownProfile, balance, touchJobs } from "./core.js";
export function workspace(d, u) {
  touchJobs(d);
  const contacts = new Set(
    d.requests
      .filter(
        (r) =>
          ["accepted", "lent"].includes(r.status) &&
          (r.senderId === u.id || r.ownerId === u.id),
      )
      .map((r) => (r.senderId === u.id ? r.ownerId : r.senderId)),
  );
  const people = d.users
    .filter(
      (x) =>
        (x.verified || x.emailOnly || x.marketAuthor) && x.role === "student",
    )
    .map((x) => ({
      ...cleanProfile(x),
      ...(contacts.has(x.id)
        ? { contact: { email: x.email, mobile: x.mobile } }
        : {}),
    }));
  const reviews = d.reviews.filter(
    (r) =>
      !r.removed &&
      (r.marketReview ||
        d.purchases.some((p) => p.id === r.purchaseId && p.status === "paid")),
  );
  const ps = d.purchases.filter((p) => p.buyerId === u.id);
  const notes = d.notes
    .filter(
      (n) =>
        !n.removed ||
        n.ownerId === u.id ||
        ps.some((p) => p.noteId === n.id && p.status === "paid"),
    )
    .map((n) => {
      const rr = reviews.filter((r) => r.noteId === n.id);
      const { images, material, sourcePdfKey, ...rest } = n;
      return {
        ...rest,
        rating: rr.length
          ? rr.reduce((a, r) => a + r.rating, 0) / rr.length
          : 0,
        reviewCount: rr.length,
        previewText: material?.[0]?.[1] || n.description,
        hasImages: !!images?.length,
        hasPdf: !!sourcePdfKey,
        saved: d.bookmarks.some((x) => x.userId === u.id && x.noteId === n.id),
      };
    });
  const C = reviews.length
    ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length
    : 0;
  const contributors = people
    .map((p) => {
      const ns = d.notes.filter((n) => n.ownerId === p.id && !n.removed);
      const rr = reviews.filter((r) => ns.some((n) => n.id === r.noteId));
      return {
        ...p,
        count: ns.length,
        reviews: rr.length,
        score: (rr.reduce((a, r) => a + r.rating, 0) + 5 * C) / (rr.length + 5),
      };
    })
    .filter((p) => p.reviews)
    .sort((a, b) => b.score - a.score || b.reviews - a.reviews);
  return {
    user: ownProfile(u),
    people,
    notes,
    posts: d.posts.filter((p) => !p.removed),
    requests: d.requests.filter(
      (r) => r.ownerId === u.id || r.senderId === u.id,
    ),
    purchases: ps.map(({ sender, ...p }) => p),
    reviews,
    contributors,
    notifications: d.notifications
      .filter((n) => n.userId === u.id)
      .slice(0, 80),
    activity: d.activity
      .filter((a) =>
        a.kind === "note"
          ? d.notes.some((n) => n.id === a.targetId && !n.removed)
          : d.posts.some((p) => p.id === a.targetId && !p.removed),
      )
      .slice(0, 80),
    sales: [...d.purchases, ...(d.marketSales || [])]
      .filter(
        (p) => p.ownerId === u.id && ["paid", "refunded"].includes(p.status),
      )
      .map((p) => ({
        id: p.id,
        noteId: p.noteId,
        amount: p.amount,
        share: p.share,
        fee: p.fee,
        status: p.status,
        createdAt: p.createdAt,
      })),
    balance: balance(d, u.id),
    refunds: d.refunds.filter((r) => r.ownerId === u.id),
    withdrawals: d.withdrawals.filter((r) => r.ownerId === u.id),
    settings: d.settings,
  };
}
