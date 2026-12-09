import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { api } from "../lib/api";
import { Modal, Btn, ErrorBox, Badge } from "./UI";
export default function NoteReader({ note, onClose }) {
  const [page, setPage] = useState(0),
    [content, setContent] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true,
      url;
    setContent(null);
    setError("");
    api
      .get("/notes", {
        params: { id: note.id, action: "page", page },
        responseType: note.hasImages || note.hasPdf ? "blob" : "json",
      })
      .then((r) => {
        if (!active) return;
        if (note.hasImages || note.hasPdf) url = URL.createObjectURL(r.data);
        if (active) setContent(url || r.data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [page, note.id, note.hasImages, note.hasPdf]);
  return (
    <Modal
      title={note.title}
      subtitle="Authorized reading view · all pages are protected by your session."
      onClose={onClose}
      wide
    >
      <div className="between">
        <Badge tone={note.tone}>{note.course}</Badge>
        <small className="muted">
          Page {page + 1} of {note.pages}
        </small>
      </div>
      <ErrorBox>{error}</ErrorBox>
      {!content && !error ? (
        <div className="empty">
          <LoaderCircle size={20} className="spin" />
          Opening page…
        </div>
      ) : (
        content &&
        (note.hasPdf ? (
          <div className="pdf-page">
            <object
              data={content + "#toolbar=0&navpanes=0"}
              type="application/pdf"
              aria-label={`PDF page ${page + 1}`}
              style={{
                width: "100%",
                height: "min(52vh, 540px)",
                margin: "12px 0",
              }}
            >
              <p>Your browser cannot display PDFs inline.</p>
            </object>
            <a
              className="text-link"
              href={content}
              download={`${note.title} - page ${page + 1}.pdf`}
            >
              Download this page
            </a>
          </div>
        ) : note.hasImages ? (
          <img
            src={content}
            className="uploaded-preview"
            alt={`Note page ${page + 1}`}
          />
        ) : (
          <article className="paper-preview">
            <small>
              {note.course} · SECTION {page + 1}
            </small>
            <h3>{content.heading}</h3>
            {content.paragraphs.map((p, i) => (
              <p key={i} style={{ marginTop: 12 }}>
                {p}
              </p>
            ))}
          </article>
        ))
      )}
      <div className="between">
        <Btn
          variant="secondary"
          disabled={page === 0}
          onClick={() => setPage((n) => n - 1)}
        >
          <ChevronLeft size={14} />
          Previous
        </Btn>
        <Btn
          variant="secondary"
          disabled={page >= note.pages - 1}
          onClick={() => setPage((n) => n + 1)}
        >
          Next
          <ChevronRight size={14} />
        </Btn>
      </div>
    </Modal>
  );
}
