import { checksum, cleanProfile } from "../server/services/core.js";

// Project only newly published resources across private student workspaces.
// The catalogue is committed with its owner record, not in a second write.
// Sessions, contacts, buyer libraries, and demo administrator roles stay isolated.
export function attachMarketplace(d, space, catalogues) {
  const member = (uid) => "member_" + checksum(space + ":" + uid);
  const ownUsers = new Map(d.users.map((u) => [member(u.id), u.id]));
  const hidden = new Set(
    d.reports.filter((r) => r.status === "removed").map((r) => r.targetId),
  );
  const seenUsers = new Set(d.users.map((u) => u.id));
  d.marketSales = [];
  for (const c of catalogues) {
    for (const profile of c.people || [])
      if (!seenUsers.has(profile.id)) {
        d.users.push({ ...profile, marketAuthor: true, active: false });
        seenUsers.add(profile.id);
      }
    for (const note of c.notes || []) {
      d.notes.push({
        ...note,
        marketNote: true,
        removed: note.removed || hidden.has(note.id),
      });
      if (!note.removed && !hidden.has(note.id))
        d.activity.push({
          id: "market_" + note.id,
          actorId: note.ownerId,
          kind: "note",
          title: note.title,
          targetId: note.id,
          course: note.course,
          createdAt: note.createdAt,
          marketEvent: true,
        });
    }
    for (const review of c.reviews || [])
      d.reviews.push({
        ...review,
        marketReview: true,
        removed: hidden.has(review.id),
      });
    for (const sale of c.sales || []) {
      const ownerId = ownUsers.get(sale.ownerId);
      if (!ownerId) continue;
      d.marketSales.push({ ...sale, ownerId });
      const key = `market_${sale.id}_${sale.status}`;
      if (!d.notifications.some((n) => n.id === key))
        d.notifications.unshift({
          id: key,
          userId: ownerId,
          title:
            sale.status === "paid"
              ? "Your note was purchased"
              : "Sale refunded",
          message: `${sale.title} · BDT ${sale.share} ${sale.status === "paid" ? "simulated provider credit" : "credit reversed"}.`,
          link: "/earnings",
          read: false,
          createdAt: Date.now(),
        });
    }
  }
  d.activity.sort((a, b) => b.createdAt - a.createdAt);
  return function commitLocalChanges() {
    const visible = new Map(
      d.notes.filter((n) => n.campusShared).map((n) => [n.id, n]),
    );
    const authors = new Set();
    const notes = [...visible.values()]
      .filter((n) => !n.marketNote)
      .map((n) => {
        authors.add(n.ownerId);
        const {
          id,
          title,
          course,
          topic,
          description,
          department,
          semester,
          price,
          images,
          pages,
          sourcePdfKey,
          createdAt,
          removed,
          tone,
        } = n;
        return {
          id,
          title,
          course,
          topic,
          description,
          department,
          semester,
          price,
          images,
          pages,
          ...(sourcePdfKey ? { sourcePdfKey } : {}),
          createdAt,
          removed,
          tone,
          campusShared: true,
          ownerId: member(n.ownerId),
        };
      });
    const sales = d.purchases
      .filter(
        (p) => visible.has(p.noteId) && ["paid", "refunded"].includes(p.status),
      )
      .map((p) => {
        const n = visible.get(p.noteId);
        return {
          id: p.id,
          noteId: n.id,
          title: n.title,
          ownerId: n.marketNote ? n.ownerId : member(n.ownerId),
          amount: p.amount,
          share: p.share,
          fee: p.fee,
          status: p.status,
          createdAt: p.createdAt,
        };
      });
    const eligible = new Set(
      sales.filter((s) => s.status === "paid").map((s) => s.id),
    );
    const reviews = d.reviews
      .filter(
        (r) => !r.marketReview && !r.removed && eligible.has(r.purchaseId),
      )
      .map((r) => {
        authors.add(r.buyerId);
        return {
          id: r.id,
          noteId: r.noteId,
          buyerId: member(r.buyerId),
          rating: r.rating,
          comment: r.comment,
          createdAt: r.createdAt,
        };
      });
    const people = d.users
      .filter((u) => !u.marketAuthor && authors.has(u.id))
      .map((u) => ({ ...cleanProfile(u), id: member(u.id) }));
    if (notes.length || sales.length)
      d.exchange = { notes, people, sales, reviews };
    d.users = d.users.filter((u) => !u.marketAuthor);
    d.notes = d.notes.filter((n) => !n.marketNote);
    d.reviews = d.reviews.filter((r) => !r.marketReview);
    d.activity = d.activity.filter((a) => !a.marketEvent);
    delete d.marketSales;
  };
}
