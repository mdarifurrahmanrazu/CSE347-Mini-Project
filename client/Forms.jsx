import { useState } from "react";
import { UploadCloud, Plus, Flag, Send, FileImage } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useWorkspace } from "../contexts/Workspace";
import { Modal, Field, Btn, ErrorBox, useAction } from "./UI";
import { cash, routeFor } from "../lib/api";
export function NoteForm({ note, onClose }) {
  const { user, data, mutate } = useWorkspace();
  const nav = useNavigate(),
    a = useAction();
  const [price, setPrice] = useState(note?.price || 0),
    [paid, setPaid] = useState(!!note?.price),
    [files, setFiles] = useState([]);
  const isPdf = (file) =>
    file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    f.set("price", paid ? price : 0);
    await a.run(async () => {
      if (!note && !files.length)
        throw new Error("Choose one PDF document or 1–8 note images.");
      const hasPdf = files.some(isPdf);
      if (hasPdf && files.length !== 1)
        throw new Error("Upload one PDF at a time, without images.");
      if (files.length > 8) throw new Error("Choose up to eight note images.");
      if (
        files.some(
          (f) =>
            !isPdf(f) &&
            (!["image/jpeg", "image/png"].includes(f.type) || f.size > 2097152),
        ) ||
        files.reduce((n, f) => n + f.size, 0) > 3500000
      )
        throw new Error(
          "Choose one PDF under 3.5 MB, or JPEG/PNG images under 2 MB each and 3.5 MB combined.",
        );
      f.delete("images");
      files.forEach((file) => f.append(hasPdf ? "pdf" : "images", file));
      let result;
      if (note)
        result = await mutate(
          "/notes",
          { ...Object.fromEntries(f), id: note.id },
          "put",
          "Note updated.",
        );
      else
        result = await mutate(
          "/notes",
          f,
          "post",
          "Your notes are now published.",
        );
      onClose();
      nav("/notes/" + result.id);
    });
  }
  return (
    <Modal
      title={note ? "Edit your note" : "Share your notes"}
      subtitle="A useful resource for someone else’s next study session."
      onClose={onClose}
      wide
    >
      <form className="form" onSubmit={submit}>
        <Field label="Note title">
          <input
            required
            name="title"
            minLength={3}
            maxLength={100}
            defaultValue={note?.title}
            placeholder="e.g. Data Structures revision guide"
          />
        </Field>
        <div className="form-grid">
          <Field label="Course code">
            <input
              name="course"
              required
              defaultValue={note?.course}
              placeholder="CSE 207"
            />
          </Field>
          <Field label="Topic">
            <input
              name="topic"
              required
              defaultValue={note?.topic}
              placeholder="Trees and graphs"
            />
          </Field>
          <Field label="Department">
            <input
              name="department"
              required
              defaultValue={note?.department || user.department}
            />
          </Field>
          <Field label="Semester">
            <input
              name="semester"
              required
              defaultValue={note?.semester || user.semester}
            />
          </Field>
        </div>
        <Field label="Description">
          <textarea
            name="description"
            required
            minLength={8}
            rows={3}
            defaultValue={note?.description}
            placeholder="What will students learn from these notes?"
          />
        </Field>
        {!note && (
          <label className="upload-zone">
            <UploadCloud size={26} />
            <b>
              {files.length
                ? files.some(isPdf)
                  ? "PDF selected"
                  : `${files.length} image${files.length > 1 ? "s" : ""} selected`
                : "Choose a PDF or note images"}
            </b>
            <span>One PDF or up to 8 JPEG/PNG images · 3.5 MB total</span>
            <input
              type="file"
              accept=".pdf,application/pdf,image/png,image/jpeg"
              multiple
              onChange={(e) => setFiles([...e.target.files])}
            />
            {files.map((f) => (
              <small key={f.name}>
                <FileImage size={12} />
                {f.name}
              </small>
            ))}
          </label>
        )}
        <div className="form-grid">
          <Field label="Access">
            <select
              value={paid ? "paid" : "free"}
              onChange={(e) => {
                setPaid(e.target.value === "paid");
                if (!price) setPrice(100);
              }}
            >
              <option value="free">Free for students</option>
              <option value="paid">Paid resource</option>
            </select>
          </Field>
          {paid && (
            <Field label="Price (BDT)">
              <input
                type="number"
                required
                min={data.settings.minPrice}
                max={data.settings.maxPrice}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </Field>
          )}
        </div>
        {paid && (
          <div className="notice">
            Your share: {cash((price * data.settings.providerPercent) / 100)} (
            {data.settings.providerPercent}%) · Platform:{" "}
            {cash((price * (100 - data.settings.providerPercent)) / 100)}
          </div>
        )}
        {!note && (
          <label className="checkbox">
            <input type="checkbox" name="rights" value="true" required />I own
            these notes or have permission to publish them in the shared campus
            marketplace.
          </label>
        )}
        <ErrorBox>{a.error}</ErrorBox>
        <div className="form-actions">
          <Btn type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Btn>
          <Btn busy={a.busy}>
            <UploadCloud size={16} />
            {note ? "Save changes" : "Publish notes"}
          </Btn>
        </div>
      </form>
    </Modal>
  );
}
export function PostForm({ kind, onClose }) {
  const { user, mutate } = useWorkspace(),
    a = useAction(),
    nav = useNavigate();
  const titles = {
    study: "Create a study request",
    capstone: "Share a capstone project",
    book: "List a book",
  };
  return (
    <Modal
      title={titles[kind]}
      subtitle="Connect with your East West University community."
      onClose={onClose}
    >
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          const b = Object.fromEntries(new FormData(e.currentTarget));
          a.run(async () => {
            const r = await mutate(
              "/community",
              { ...b, kind, action: "create" },
              "post",
              "Published to your workspace.",
            );
            onClose();
            nav(routeFor(kind) + "/" + r.id);
          });
        }}
      >
        <Field label={kind === "book" ? "Book title" : "Title"}>
          <input name="title" required minLength={3} maxLength={110} />
        </Field>
        <div className="form-grid">
          <Field label="Course code">
            <input name="course" required placeholder="CSE 347" />
          </Field>
          <Field label="Department">
            <input name="department" defaultValue={user.department} required />
          </Field>
        </div>
        <Field label="Semester">
          <input name="semester" defaultValue={user.semester} required />
        </Field>
        {kind === "book" ? (
          <div className="form-grid">
            <Field label="Author">
              <input name="author" required />
            </Field>
            <Field label="Condition">
              <select name="condition">
                <option>Very good</option>
                <option>Like new</option>
                <option>Good</option>
                <option>Fair</option>
              </select>
            </Field>
          </div>
        ) : (
          <Field label={kind === "capstone" ? "Skills needed" : "Study topics"}>
            <input
              name="skills"
              placeholder={
                kind === "capstone"
                  ? "React, Figma, research"
                  : "Normalization, relational algebra"
              }
            />
          </Field>
        )}
        <Field label={kind === "book" ? "Lending details" : "Description"}>
          <textarea
            rows={4}
            name="body"
            required
            minLength={8}
            placeholder="Share the details. Keep personal contact information private."
          />
        </Field>
        <ErrorBox>{a.error}</ErrorBox>
        <div className="form-actions">
          <Btn type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Btn>
          <Btn busy={a.busy}>
            <Plus size={16} />
            Publish
          </Btn>
        </div>
      </form>
    </Modal>
  );
}
export function ReportForm({ targetType, targetId, onClose }) {
  const { mutate } = useWorkspace(),
    a = useAction();
  return (
    <Modal
      title="Report content"
      subtitle="A moderator will review your report. Your identity is not shown to the author."
      onClose={onClose}
    >
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          const reason = new FormData(e.currentTarget).get("reason");
          a.run(async () => {
            await mutate(
              "/notes",
              { action: "report", targetType, targetId, reason },
              "post",
              "Report sent to the moderation team.",
            );
            onClose();
          });
        }}
      >
        <Field label="What should we review?">
          <textarea
            name="reason"
            required
            minLength={5}
            maxLength={600}
            rows={4}
          />
        </Field>
        <ErrorBox>{a.error}</ErrorBox>
        <Btn busy={a.busy}>
          <Flag size={15} />
          Submit report
        </Btn>
      </form>
    </Modal>
  );
}
