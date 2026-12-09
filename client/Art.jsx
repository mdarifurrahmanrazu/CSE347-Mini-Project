import { useId } from "react";
export function BrandMark() {
  return (
    <svg viewBox="0 0 42 42" fill="none" aria-hidden="true">
      <path d="M3 9.2 18.8 15v22L3 30.4Z" fill="#154e58" />
      <path d="m21.4 14.2 16.8-6.1v22.1l-16.8 6.2Z" fill="#21887c" />
      <path d="M4 4.8 20.4 11l16-6-7.1 7.4-8.9 3.4-8.6-3.2Z" fill="#59ae9e" />
      <path
        d="m8 16 6 2.2M8 21l6 2.2"
        stroke="#a2d1c5"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function ModuleArt({ type }) {
  return (
    <svg
      className="module-art"
      viewBox="0 0 56 48"
      fill="none"
      strokeWidth="1.6"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {type === "note" ? (
        <g stroke="#5487c6">
          <path d="m6 19 27-10 17 12-27 11Z" fill="#87b4e1" />
          <path d="M6 21v5l17 11 27-11v-5L23 32Z" fill="#e0edfa" />
          <path d="m6 27 17 11 27-11" />
          <path d="m10 10 24-8 16 10-25 9Z" fill="#cadff5" />
          <path d="M10 10v10l15 10 25-10v-8l-25 9Z" fill="#b5d2ed" />
          <path d="m25 21 1 8 23-9v-7Z" fill="#f4f8ff" />
          <path d="m18 11 14-5m-12 8 9-3" />
          <path d="m36 17 3 5 2-2 2 1-1-6" fill="#5a8bc3" />
        </g>
      ) : type === "study" ? (
        <g stroke="#9277c1">
          <circle cx="16" cy="15" r="7" fill="#d2c4eb" />
          <circle cx="38" cy="14" r="6" fill="#c9b6e6" />
          <path
            d="M3 36c1-9 6-13 13-13 7 0 12 5 13 13-6 6-19 6-26 0Z"
            fill="#d7c9ec"
          />
          <path d="M29 25q5-6 11-3 10 3 11 13-6 5-18 3" fill="#c2acdF" />
          <circle cx="27" cy="21" r="7" fill="#ece3f7" />
          <path d="M15 40q1-12 12-12 12 0 13 12-12 7-25 0Z" fill="#eee6f7" />
        </g>
      ) : type === "capstone" ? (
        <g stroke="#519e96">
          <path d="m26 15-13 13m16-13 13 13m-26 5h23" strokeWidth="2.4" />
          <path d="m19 4 8-3 8 5v10l-8 4-8-5Z" fill="#bde0cf" />
          <path d="m19 4 8 5 8-3m-8 3v11" />
          <path d="m3 27 9-4 9 5v10l-9 5-9-6Z" fill="#d2ece2" />
          <path d="m3 27 9 6 9-5m-9 5v10" />
          <path d="m34 27 8-4 9 5v10l-9 5-8-6Z" fill="#91cabd" />
          <path d="m34 27 8 6 9-5m-9 5v10" />
        </g>
      ) : (
        <g stroke="#bb9252">
          <path d="m6 11 8-1 3 29-8 1Z" fill="#e8cc97" />
          <path d="m17 6 9-1 1 34-9 1Z" fill="#f6e3b9" />
          <path d="m28 10 7-2 9 30-8 2Z" fill="#e6bd7d" />
          <path d="m37 6 7-2 11 31-8 2Z" fill="#f6deb0" />
          <path d="m8 15 6-1m-5 19 7-1m3-23 6-1m-6 25h7m5-17 5-2m2 18 5-2m-2-20 6-2" />
        </g>
      )}
    </svg>
  );
}
export function NoteCover({ note, large = false }) {
  const uid = useId().replace(/:/g, "");
  const colors = {
    blue: ["#dceafa", "#547fa8", "#afcae7"],
    violet: ["#e9e1f5", "#8a70ad", "#cabbde"],
    sand: ["#f1e6cf", "#ab8b52", "#d7c099"],
    mint: ["#d9eae1", "#598675", "#b3cfc0"],
  };
  const [bg, ink, line] = colors[note.tone] || colors.blue;
  return (
    <svg
      className={`note-cover ${large ? "large" : ""}`}
      viewBox="0 0 66 78"
      role="img"
      aria-label={`${note.course} note cover`}
    >
      <defs>
        <pattern id={uid} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M6 0H0V6" fill="none" stroke={line} strokeWidth=".45" />
        </pattern>
      </defs>
      <rect width="66" height="78" rx="4" fill={bg} />
      <rect
        x="2"
        y="1"
        width="63"
        height="75"
        rx="3"
        fill={`url(#${uid})`}
        stroke={line}
        strokeWidth=".7"
      />
      <rect x="3.7" y="0" width="3" height="78" fill={line} opacity=".55" />
      <text
        x="12"
        y="14"
        fill={ink}
        fontSize="6.7"
        fontWeight="700"
        fontFamily="Georgia"
      >
        {note.course}
      </text>
      <path d="M12 19h33" stroke={ink} opacity=".4" />
      {note.tone === "blue" ? (
        <g stroke={ink} strokeWidth="1.3" fill={bg}>
          <path d="m33 29-12 16h24L33 29Zm-12 16-8 15m8-15 9 15m15-15-6 15m6-15 10 15" />
          {[
            [33, 29],
            [21, 45],
            [45, 45],
            [13, 60],
            [30, 60],
            [39, 60],
            [55, 60],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="3.5" />
          ))}
        </g>
      ) : note.tone === "violet" ? (
        <g fill="none" stroke={ink} strokeWidth="1.3">
          <ellipse cx="34" cy="32" rx="16" ry="6" />
          <path d="M18 32v21c0 9 32 9 32 0V32m-32 9c0 9 32 9 32 0m-32 8c0 9 32 9 32 0" />
        </g>
      ) : note.tone === "sand" ? (
        <g fill={ink} fontFamily="Georgia" fontStyle="italic">
          <text x="13" y="38" fontSize="13">
            ∫ f(x) dx
          </text>
          <path
            d="M14 61V42m-4 16h45m-38 0q8-24 19-5t17-4"
            stroke={ink}
            fill="none"
            strokeWidth="1"
          />
        </g>
      ) : (
        <g stroke={ink} fill={bg}>
          <rect x="23" y="25" width="23" height="10" rx="2" />
          <path d="M34 35v12H16v8m18-8h17v8" />
          <rect x="9" y="55" width="15" height="9" rx="2" />
          <rect x="43" y="55" width="15" height="9" rx="2" />
        </g>
      )}
      <text
        x="12"
        y="71"
        fill={ink}
        fontFamily="sans-serif"
        fontSize="3.6"
        letterSpacing="1"
      >
        STUDY NOTES
      </text>
    </svg>
  );
}
