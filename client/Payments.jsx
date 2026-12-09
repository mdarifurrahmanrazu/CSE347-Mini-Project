import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Wallet,
  ArrowDownLeft,
  TrendingUp,
  ReceiptText,
  LockKeyhole,
  CreditCard,
  Info,
} from "lucide-react";
import { useWorkspace } from "../contexts/Workspace";
import {
  Modal,
  Btn,
  Field,
  ErrorBox,
  useAction,
  PageHead,
  Badge,
  Empty,
} from "../components/UI";
import { cash, day } from "../lib/api";
export function Checkout({ note, onClose }) {
  const { data, user, mutate } = useWorkspace(),
    a = useAction();
  const existing = data.purchases.find(
    (p) => p.noteId === note.id && p.status === "pending",
  );
  const [method, setMethod] = useState("gateway"),
    [order, setOrder] = useState(existing?.id || ""),
    [done, setDone] = useState("");
  return (
    <Modal
      title={
        done
          ? "Checkout update"
          : order
            ? "Simulated bKash checkout"
            : "Get this resource"
      }
      subtitle="Coursework demonstration · no real money is transferred."
      onClose={onClose}
    >
      <div className="payment-summary">
        <div className="payment-logo">
          bKash <small>SIMULATION</small>
        </div>
        <h3>{note.title}</h3>
        <div className="between">
          <span>Resource price</span>
          <b>{cash(note.price)}</b>
        </div>
      </div>
      {done ? (
        <div className="form">
          <div className="notice">
            <ShieldCheck size={20} />
            {done}
          </div>
          <Link className="btn primary" to="/library" onClick={onClose}>
            Open my library
          </Link>
        </div>
      ) : order ? (
        <div className="form">
          <p className="muted">
            Choose a test outcome. Campus Sync never asks for a wallet PIN or
            OTP.
          </p>
          <ErrorBox>{a.error}</ErrorBox>
          {[
            ["success", "Simulate successful payment", "primary"],
            ["fail", "Simulate failed payment", "secondary"],
            ["cancel", "Cancel transaction", "secondary"],
          ].map(([v, t, s]) => (
            <Btn
              key={v}
              variant={s}
              busy={a.busy}
              onClick={() =>
                a.run(async () => {
                  await mutate("/finance", {
                    action: "complete",
                    id: order,
                    outcome: v,
                  });
                  setDone(
                    v === "success"
                      ? "Payment verified in the simulator. Your PDF is being prepared."
                      : v === "fail"
                        ? "Simulation failed. No funds moved and the PDF remains locked."
                        : "Transaction cancelled. No funds moved.",
                  );
                })
              }
            >
              {t}
            </Btn>
          ))}
        </div>
      ) : (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget));
            a.run(async () => {
              const p = await mutate("/finance", {
                ...f,
                action: "purchase",
                noteId: note.id,
                method,
              });
              if (method === "manual")
                setDone(
                  "Demo TrxID submitted. The PDF stays locked until an administrator verifies it.",
                );
              else setOrder(p.id);
            });
          }}
        >
          <Field label="Payment method">
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="gateway">bKash gateway — simulation</option>
              <option value="manual">
                Manual TrxID — administrator verification
              </option>
            </select>
          </Field>
          {method === "manual" && (
            <>
              <div className="notice">
                Do not transfer money. Invent a test TrxID and use the demo
                mobile number below.
              </div>
              <Field label="Demo transaction ID">
                <input
                  name="trx"
                  required
                  minLength={6}
                  maxLength={24}
                  pattern="[A-Za-z0-9]+"
                  placeholder="e.g. DEMOTRX123"
                />
              </Field>
              <Field label="Simulated sender number">
                <input
                  name="sender"
                  defaultValue={user.mobile}
                  pattern="01[3-9][0-9]{8}"
                  required
                />
              </Field>
            </>
          )}
          <ErrorBox>{a.error}</ErrorBox>
          <Btn busy={a.busy}>
            <LockKeyhole size={15} />
            {method === "gateway"
              ? "Continue to simulator"
              : "Submit for verification"}
          </Btn>
        </form>
      )}
    </Modal>
  );
}
export function RefundForm({ purchase, onClose }) {
  const { mutate } = useWorkspace(),
    a = useAction();
  return (
    <Modal
      title="Request a refund"
      subtitle="Within 24 hours of payment. All refunds in this workspace are simulated."
      onClose={onClose}
    >
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget));
          a.run(async () => {
            await mutate(
              "/finance",
              { ...f, action: "refund", id: purchase.id },
              "post",
              "Refund submitted for review.",
            );
            onClose();
          });
        }}
      >
        <Field label="Reason">
          <select name="category">
            <option>Misdescribed note</option>
            <option>PDF delayed</option>
          </select>
        </Field>
        <Field label="Explain the issue">
          <textarea required minLength={5} name="reason" rows={3} />
        </Field>
        <ErrorBox>{a.error}</ErrorBox>
        <Btn busy={a.busy}>Submit request</Btn>
      </form>
    </Modal>
  );
}
export default function Earnings() {
  const { data, user, mutate } = useWorkspace();
  const [open, setOpen] = useState(false),
    [tab, setTab] = useState("Sales");
  const a = useAction();
  return (
    <>
      <PageHead
        eyebrow="PROVIDER WORKSPACE"
        title="Earnings & Payouts"
        description="A clear view of your note sales and provider balance."
        action={
          <Btn onClick={() => setOpen(true)}>
            <ArrowDownLeft size={16} />
            Request withdrawal
          </Btn>
        }
      />
      <div className="simulation-banner">
        <Info size={16} />
        Academic demo. All balances, payments, and payouts are simulated.
      </div>
      <div className="stat-grid">
        {[
          [Wallet, "Available balance", cash(data.balance)],
          [
            TrendingUp,
            "Total earnings",
            cash(
              data.sales
                .filter((p) => p.status === "paid")
                .reduce((s, p) => s + p.share, 0),
            ),
          ],
          [
            ReceiptText,
            "Verified sales",
            data.sales.filter((p) => p.status === "paid").length,
          ],
        ].map(([I, t, v]) => (
          <div className="panel stat" key={t}>
            <I size={20} />
            <span>{t}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <div className="list-tabs">
        <div className="pills">
          {["Sales", "Withdrawals"].map((t) => (
            <button
              className={t === tab ? "on" : ""}
              key={t}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <small className="muted">
          Current provider share: {data.settings.providerPercent}%
        </small>
      </div>
      <div className="panel table-wrap">
        {tab === "Sales" ? (
          <table>
            <thead>
              <tr>
                <th>Resource</th>
                <th>Sale amount</th>
                <th>Your share</th>
                <th>Platform fee</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.sales.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link to={"/notes/" + p.noteId}>
                      {data.notes.find((n) => n.id === p.noteId)?.title}
                    </Link>
                    <small>{day(p.createdAt)}</small>
                  </td>
                  <td>{cash(p.amount)}</td>
                  <td>{cash(p.share)}</td>
                  <td>{cash(p.fee)}</td>
                  <td>
                    <Badge tone="mint">{p.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Requested on</th>
                <th>Amount</th>
                <th>Demo destination</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.withdrawals.map((w) => (
                <tr key={w.id}>
                  <td>{day(w.createdAt)}</td>
                  <td>{cash(w.amount)}</td>
                  <td>{w.mobile}</td>
                  <td>
                    <Badge tone="sand">{w.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!(tab === "Sales" ? data.sales : data.withdrawals).length && (
          <Empty
            title={tab === "Sales" ? "No sales yet" : "No withdrawal requests"}
            text={
              tab === "Sales"
                ? "Publish a paid note to get started."
                : "Requests and decisions will appear here."
            }
          />
        )}
      </div>
      {open && (
        <Modal
          title="Request a withdrawal"
          subtitle="Simulated payout to your verified profile number."
          onClose={() => setOpen(false)}
        >
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault();
              const amount = new FormData(e.currentTarget).get("amount");
              a.run(async () => {
                await mutate(
                  "/finance",
                  { action: "withdraw", amount },
                  "post",
                  "Withdrawal requested.",
                );
                setOpen(false);
                setTab("Withdrawals");
              });
            }}
          >
            <div className="notice">
              Available: {cash(data.balance)} · Minimum:{" "}
              {cash(data.settings.minWithdrawal)}
            </div>
            <Field label="Amount (BDT)">
              <input
                name="amount"
                type="number"
                required
                min={data.settings.minWithdrawal}
                max={Math.max(data.balance, data.settings.minWithdrawal)}
                step="0.01"
              />
            </Field>
            <Field label="Verified mobile">
              <input readOnly value={user.mobile} />
            </Field>
            <ErrorBox>{a.error}</ErrorBox>
            <Btn
              busy={a.busy}
              disabled={data.balance < data.settings.minWithdrawal}
            >
              {data.balance < data.settings.minWithdrawal
                ? "Below withdrawal minimum"
                : "Submit request"}
            </Btn>
          </form>
        </Modal>
      )}
    </>
  );
}
