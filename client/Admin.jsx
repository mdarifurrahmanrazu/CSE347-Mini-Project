import { useState, useEffect, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Users,
  BookOpen,
  Wallet,
  Flag,
  Plus,
  ShieldCheck,
  Download,
  Search,
  BarChart3,
  Check,
  X,
} from "lucide-react";
import { api, cash, day } from "../lib/api";
import { useWorkspace } from "../contexts/Workspace";
import {
  PageHead,
  Btn,
  Field,
  Modal,
  Badge,
  Empty,
  ErrorBox,
  useAction,
  Avatar,
} from "../components/UI";
export default function Admin() {
  const { section = "overview" } = useParams(),
    { user, data, refresh, say } = useWorkspace(),
    a = useAction();
  const [d, setD] = useState(null),
    [error, setError] = useState(""),
    [modal, setModal] = useState(""),
    [q, setQ] = useState(""),
    [tab, setTab] = useState("Transactions"),
    [target, setTarget] = useState(null);
  const load = useCallback(async () => {
    try {
      const r = await api.get("/admin");
      setD(r.data);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load, section]);
  async function action(b) {
    await api.post("/admin", b);
    await Promise.all([load(), refresh()]);
    say("Administrator action saved.");
    setModal("");
  }
  const name = (id) => d?.users.find((u) => u.id === id)?.name || "Student";
  const note = (id) =>
    data.notes.find((n) => n.id === id)?.title || "Archived note";
  if (!d)
    return (
      <div className="panel padded">
        <p>Loading administration…</p>
        <ErrorBox>{error}</ErrorBox>
        {error && <Btn onClick={load}>Try again</Btn>}
      </div>
    );
  const financial = user.role === "admin";
  if (!financial && ["finance", "settings"].includes(section))
    return (
      <Empty
        title="Administrator permission required"
        text="Moderators can manage student accounts and content reports."
      />
    );
  const sales = d.purchases.filter((p) => p.status === "paid");
  const stats = [
    ["Students", d.counts.students, Users],
    ["Published notes", d.counts.notes, BookOpen],
    ["Pending reports", d.counts.reports, Flag],
    ...(financial
      ? [
          [
            "Verified revenue",
            cash(sales.reduce((a, p) => a + p.amount, 0)),
            Wallet,
          ],
        ]
      : []),
  ];
  const titles = {
    overview: "Administration overview",
    users: "User management",
    moderation: "Content moderation",
    finance: "Finance & payments",
    settings: "System settings",
    audit: "Audit trail",
  };
  function exportReport() {
    const rows = [
      [
        "Transaction",
        "Note",
        "Amount BDT",
        "Provider share",
        "Platform fee",
        "Status",
        "Date",
      ],
      ...d.purchases.map((p) => [
        p.trx,
        note(p.noteId),
        p.amount,
        p.share,
        p.fee,
        p.status,
        day(p.createdAt),
      ]),
    ];
    const csv = rows
      .map((r) =>
        r
          .map(
            (v) =>
              '"' +
              String(v)
                .replace(/^[=+@-]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const el = document.createElement("a");
    el.href = url;
    el.download = "campus-sync-simulated-transactions.csv";
    el.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <PageHead
        eyebrow={
          financial ? "RESTRICTED ADMINISTRATION" : "MODERATOR WORKSPACE"
        }
        title={titles[section] || "Administration"}
        description="University operations, community trust, and platform oversight."
        action={
          section === "users" && financial ? (
            <Btn onClick={() => setModal("moderator")}>
              <Plus size={16} />
              Create moderator
            </Btn>
          ) : financial && ["overview", "finance"].includes(section) ? (
            <Btn variant="secondary" onClick={exportReport}>
              <Download size={15} />
              Export report
            </Btn>
          ) : null
        }
      />
      <ErrorBox>{error || a.error}</ErrorBox>
      {section === "overview" && (
        <>
          <div className="admin-banner">
            <ShieldCheck size={29} />
            <div>
              <b>{financial ? "Administrator" : "Moderator"} workspace</b>
              <p>
                Role-restricted controls. Financial records represent simulated
                payments only.
              </p>
            </div>
          </div>
          <div className="stat-grid four">
            {stats.map(([t, v, I]) => (
              <div className="panel stat" key={t}>
                <I size={20} />
                <span>{t}</span>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <div className="detail-columns">
            <section className="panel padded">
              <h2>Operations summary</h2>
              <dl className="details-list">
                <div>
                  <dt>Pending content reports</dt>
                  <dd>{d.counts.reports}</dd>
                </div>
                <div>
                  <dt>Book listings</dt>
                  <dd>{d.books.length}</dd>
                </div>
                {financial && (
                  <>
                    <div>
                      <dt>Manual payments awaiting verification</dt>
                      <dd>
                        {
                          d.purchases.filter(
                            (p) => p.status === "pending verification",
                          ).length
                        }
                      </dd>
                    </div>
                    <div>
                      <dt>Platform fees</dt>
                      <dd>{cash(sales.reduce((a, p) => a + p.fee, 0))}</dd>
                    </div>
                    <div>
                      <dt>Provider earnings</dt>
                      <dd>{cash(sales.reduce((a, p) => a + p.share, 0))}</dd>
                    </div>
                    <div>
                      <dt>Today's verified sales</dt>
                      <dd>
                        {cash(
                          sales
                            .filter(
                              (p) =>
                                new Date(p.paidAt).toDateString() ===
                                new Date().toDateString(),
                            )
                            .reduce((a, p) => a + p.amount, 0),
                        )}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </section>
            <section className="panel padded">
              <h2>{financial ? "Best-selling notes" : "Moderation tools"}</h2>
              {financial ? (
                Object.entries(
                  sales.reduce(
                    (acc, p) => ({
                      ...acc,
                      [p.noteId]: (acc[p.noteId] || 0) + 1,
                    }),
                    {},
                  ),
                )
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 5)
                  .map(([k, v]) => (
                    <div className="report-line" key={k}>
                      <span>{note(k)}</span>
                      <Badge tone="mint">{v} sales</Badge>
                    </div>
                  ))
              ) : (
                <Link to="/admin/moderation" className="text-link">
                  Review reported content
                </Link>
              )}
            </section>
          </div>
        </>
      )}
      {section === "users" && (
        <>
          <div className="search-field spaced">
            <Search size={16} />
            <input
              placeholder="Search name, email, or department"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="panel table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {d.users
                  .filter((u) =>
                    `${u.name} ${u.email} ${u.department}`
                      .toLowerCase()
                      .includes(q.toLowerCase()),
                  )
                  .map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.name}</strong>
                        <small>{u.email}</small>
                      </td>
                      <td>{u.role}</td>
                      <td>{u.department}</td>
                      <td>
                        <Badge tone={u.active ? "mint" : "sand"}>
                          {u.active ? "Active" : "Suspended"}
                        </Badge>
                      </td>
                      <td>
                        {u.role !== "admin" &&
                        u.id !== user.id &&
                        (financial || u.role === "student") ? (
                          <button
                            className="text-link"
                            onClick={() => {
                              setTarget(u);
                              setModal("user");
                            }}
                          >
                            {u.active ? "Suspend" : "Reactivate"}
                          </button>
                        ) : (
                          <small>Protected</small>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {section === "moderation" && (
        <div className="stack">
          {d.reports.map((r) => (
            <section className="panel padded" key={r.id}>
              <div className="between">
                <Badge>{r.targetType}</Badge>
                <Badge tone="sand">{r.status}</Badge>
              </div>
              <h3>{r.target}</h3>
              <p>{r.reason}</p>
              <small className="muted">
                Reported by {name(r.ownerId)} · {day(r.createdAt)}
              </small>
              {r.status === "pending" && (
                <div className="form-actions">
                  <Btn
                    variant="secondary"
                    busy={a.busy}
                    onClick={() =>
                      a.run(() =>
                        action({
                          action: "moderate",
                          id: r.id,
                          decision: "dismiss",
                        }),
                      )
                    }
                  >
                    Dismiss report
                  </Btn>
                  <Btn
                    variant="danger"
                    busy={a.busy}
                    onClick={() =>
                      a.run(() =>
                        action({
                          action: "moderate",
                          id: r.id,
                          decision: "remove",
                        }),
                      )
                    }
                  >
                    Remove content
                  </Btn>
                </div>
              )}
            </section>
          ))}
          {!d.reports.length && (
            <div className="panel">
              <Empty
                icon={ShieldCheck}
                title="The moderation queue is clear"
                text="Student reports on notes, reviews, and project posts will appear here."
              />
            </div>
          )}
        </div>
      )}
      {section === "finance" && (
        <>
          <div className="simulation-banner">
            Simulation only. Do not send or request real funds.
          </div>
          <div className="pills spaced">
            {[
              "Transactions",
              "Manual verification",
              "Refunds",
              "Withdrawals",
            ].map((t) => (
              <button
                className={tab === t ? "on" : ""}
                key={t}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          {tab === "Transactions" ? (
            <div className="panel table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Amount</th>
                    <th>Share / fee</th>
                    <th>Status</th>
                    <th>PDF</th>
                  </tr>
                </thead>
                <tbody>
                  {d.purchases.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.trx}</strong>
                        <small>
                          {note(p.noteId)} · {day(p.createdAt)}
                        </small>
                      </td>
                      <td>{cash(p.amount)}</td>
                      <td>
                        {cash(p.share)} / {cash(p.fee)}
                      </td>
                      <td>
                        <Badge tone="mint">{p.status}</Badge>
                      </td>
                      <td>
                        {p.status === "paid" && (
                          <button
                            className="text-link"
                            onClick={() =>
                              a.run(() =>
                                action({ action: "release", id: p.id }),
                              )
                            }
                          >
                            {p.pdfStatus === "Processing"
                              ? "Release"
                              : "Regenerate"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="stack">
              {(tab === "Manual verification"
                ? d.purchases.filter((p) => p.method === "manual")
                : tab === "Refunds"
                  ? d.refunds
                  : d.withdrawals
              ).map((r) => (
                <article className="panel padded" key={r.id}>
                  <div className="between">
                    <h3>
                      {tab === "Manual verification"
                        ? r.trx
                        : `${tab === "Refunds" ? "Refund" : "Withdrawal"} · ${name(r.ownerId)}`}
                    </h3>
                    <Badge tone="sand">{r.status}</Badge>
                  </div>
                  <p>
                    {cash(r.amount)} · {day(r.createdAt)}
                  </p>
                  <p className="muted">
                    {r.reason ||
                      (r.sender
                        ? `Demo sender ${r.sender} · ${note(r.noteId)}`
                        : `Demo destination: ${r.mobile}`)}
                  </p>
                  <div className="inline">
                    {((tab === "Manual verification" &&
                      r.status === "pending verification") ||
                      (tab === "Refunds" && r.status === "pending") ||
                      (tab === "Withdrawals" && r.status === "requested")) &&
                      ["approve", "reject"].map((s) => (
                        <Btn
                          variant={s === "approve" ? "soft" : "secondary"}
                          busy={a.busy}
                          key={s}
                          onClick={() => {
                            if (
                              s === "reject" &&
                              tab === "Manual verification"
                            ) {
                              setTarget(r);
                              setModal("reason");
                            } else
                              a.run(() =>
                                action({
                                  action:
                                    tab === "Manual verification"
                                      ? "verify"
                                      : tab === "Refunds"
                                        ? "refund"
                                        : "withdrawal",
                                  id: r.id,
                                  decision:
                                    tab === "Withdrawals"
                                      ? s === "approve"
                                        ? "approved"
                                        : "rejected"
                                      : s,
                                }),
                              );
                          }}
                        >
                          {s === "approve" ? "Approve" : "Reject"}
                        </Btn>
                      ))}
                    {tab === "Withdrawals" && r.status === "approved" && (
                      <Btn
                        busy={a.busy}
                        onClick={() =>
                          a.run(() =>
                            action({
                              action: "withdrawal",
                              id: r.id,
                              decision: "paid",
                            }),
                          )
                        }
                      >
                        Mark simulated payout paid
                      </Btn>
                    )}
                  </div>
                </article>
              ))}
              {!(
                tab === "Manual verification"
                  ? d.purchases.filter((p) => p.method === "manual")
                  : tab === "Refunds"
                    ? d.refunds
                    : d.withdrawals
              ).length && (
                <div className="panel">
                  <Empty
                    title="No requests to review"
                    text="New requests will appear in this queue."
                  />
                </div>
              )}
            </div>
          )}
        </>
      )}
      {section === "settings" && (
        <section className="panel padded narrow-form">
          <h2>Marketplace policies</h2>
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault();
              const b = Object.fromEntries(new FormData(e.currentTarget));
              a.run(() => action({ ...b, action: "settings" }));
            }}
          >
            <div className="form-grid">
              {[
                ["minPrice", "Minimum note price (BDT)"],
                ["maxPrice", "Maximum note price (BDT)"],
                ["providerPercent", "Provider share (%)"],
                ["minWithdrawal", "Minimum withdrawal (BDT)"],
              ].map(([k, t]) => (
                <Field label={t} key={k}>
                  <input
                    name={k}
                    required
                    type="number"
                    min="1"
                    max={k === "providerPercent" ? 99 : 100000}
                    defaultValue={d.settings[k]}
                  />
                </Field>
              ))}
            </div>
            <Field label="Content sharing policy">
              <textarea
                name="contentRules"
                required
                rows={4}
                defaultValue={d.settings.contentRules}
              />
            </Field>
            <p className="muted small">
              The platform receives the remaining percentage. Existing purchases
              retain their original split.
            </p>
            <Btn busy={a.busy}>Save settings</Btn>
          </form>
        </section>
      )}
      {section === "audit" && (
        <section className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Subject</th>
                <th>Performed by</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {d.audit.map((r) => (
                <tr key={r.id}>
                  <td>{r.action}</td>
                  <td>{r.subject}</td>
                  <td>{r.actor}</td>
                  <td>{day(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!d.audit.length && (
            <Empty
              title="No administrative changes yet"
              text="Account, moderation, and finance decisions are recorded here."
            />
          )}
        </section>
      )}
      {modal && (
        <Modal
          title={
            modal === "user"
              ? `${target.active ? "Suspend" : "Reactivate"} ${target.name}?`
              : modal === "reason"
                ? "Reject manual verification"
                : "Create a moderator"
          }
          onClose={() => setModal("")}
        >
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget));
              a.run(() =>
                action(
                  modal === "user"
                    ? { action: "user", id: target.id }
                    : modal === "reason"
                      ? {
                          ...f,
                          action: "verify",
                          id: target.id,
                          decision: "reject",
                        }
                      : { ...f, action: "moderator" },
                ),
              );
            }}
          >
            {modal === "user" ? (
              <p>
                This changes the account’s access and records your decision in
                the audit trail.
              </p>
            ) : modal === "reason" ? (
              <Field label="Reason shown to the buyer">
                <textarea name="reason" required minLength={3} rows={3} />
              </Field>
            ) : (
              <>
                <Field label="Full name">
                  <input name="name" required />
                </Field>
                <Field label="Staff email">
                  <input name="email" type="email" required />
                </Field>
                <Field label="Password">
                  <input
                    name="password"
                    type="password"
                    minLength={8}
                    required
                  />
                </Field>
              </>
            )}
            <ErrorBox>{a.error}</ErrorBox>
            <Btn busy={a.busy}>Confirm</Btn>
          </form>
        </Modal>
      )}
    </>
  );
}
