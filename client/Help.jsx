import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  ShieldCheck,
  GraduationCap,
  ChevronDown,
  ArrowUpRight,
  Info,
} from "lucide-react";
import { useWorkspace } from "../contexts/Workspace";
import { Btn, PageHead, ErrorBox, useAction } from "../components/UI";
export default function Help() {
  const { data, mutate } = useWorkspace(),
    nav = useNavigate(),
    a = useAction();
  return (
    <>
      <PageHead
        eyebrow="CAMPUS SYNC / CSE 347"
        title="Help & Resources"
        description="Everything you need to explore, run, and evaluate the project."
      />
      <div className="detail-columns">
        <section className="panel padded">
          <h2>
            <GraduationCap size={19} />
            Test accounts
          </h2>
          <p className="muted small">
            These are development-only accounts. Use Sign in to switch roles
            within this demo workspace.
          </p>
          {data.accounts?.map((c) => (
            <div className="test-account" key={c.title}>
              <div>
                <strong>{c.title}</strong>
                <small>{c.email}</small>
                <code>{c.password}</code>
              </div>
              <button
                className="text-link"
                onClick={() =>
                  a.run(async () => {
                    const r = await mutate("/auth", {
                      action: "login",
                      email: c.email,
                      password: c.password,
                    });
                    nav(r.user.role === "student" ? "/" : "/admin");
                  })
                }
              >
                Sign in <ArrowUpRight size={13} />
              </button>
            </div>
          ))}
          <ErrorBox>{a.error}</ErrorBox>
        </section>
        <section className="panel padded">
          <h2>
            <ShieldCheck size={18} />
            Development boundaries
          </h2>
          <div className="help-copy">
            <h3>Private learning workspace</h3>
            <p>
              {data.hosted
                ? "Choose Arif’s demo or enter an @std.ewubd.edu email each time you open the site. Your account and purchases stay with this browser. Newly published notes are shared across student workspaces; private account details are not."
                : "Local mode keeps all accounts and records in process memory. Restarting the server resets the demo."}
            </p>
            <h3>No real transactions</h3>
            <p>
              bKash checkout, manual verification, refunds, and withdrawals are
              simulated. Never transfer funds or enter a wallet PIN or OTP.
            </p>
            <h3>Development inbox</h3>
            <p>
              Email codes appear in a labeled test inbox. SMS and email delivery
              are not connected. Payment confirmation appears in the
              notification bell.
            </p>
            <h3>PDF processing</h3>
            <p>
              Paid downloads use a four-second demonstration window instead of
              the scenario’s 10–20 minutes. Free PDFs are available immediately.
            </p>
          </div>
        </section>
      </div>
      <section className="panel padded">
        <h2>Project guide</h2>
        {[
          [
            "Run the local project",
            "Extract the ZIP. Use Node.js 22.12 or newer. From server/, run npm install, then npm start. From client/ in a second terminal, run npm install, then npm run dev. Open the local address printed by Vite. No database setup is required.",
          ],
          [
            "Test the academic workflows",
            "Upload a PDF (up to 3.5 MB) or JPEG/PNG pages. Another student can download a free note immediately or unlock a paid note after a verified simulated purchase. Study and capstone requests are managed in My Requests. For book loans, accept a request, mark it lent, and mark it returned to advance the queue.",
          ],
          [
            "Test the payment and moderation workflows",
            "Choose the simulated gateway or submit an invented manual TrxID. Switch to the administrator to verify a submission, handle a refund, approve a withdrawal, or moderate a reported item. Moderators cannot access finance controls.",
          ],
          [
            "Project references",
            "The implementation follows the Fall 2026 CSE-347 proposal, usage scenario, class diagrams, DFD levels 0–1, and component views supplied for East West University. PDFs and a requirements map are included with the source.",
          ],
        ].map(([t, v]) => (
          <details className="help-accordion" key={t}>
            <summary>
              {t}
              <ChevronDown size={16} />
            </summary>
            <p>{v}</p>
          </details>
        ))}
      </section>
    </>
  );
}
