import AdmZip from "adm-zip";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url));
/** A strict allowlist: never export runtime credentials, hosted adapters, or uploads. */
export function sourceArchive() {
  const archive = new AdmZip();
  const allowFile = /\.(js|jsx|json|css|html|svg|jpg|webp|ttf|txt|md|pdf)$/;
  function visit(relative) {
    const absolute = path.join(root, relative);
    for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
      if (
        entry.isSymbolicLink() ||
        ["node_modules", "dist", "downloads", "coverage"].includes(
          entry.name,
        ) ||
        (entry.name.startsWith(".") && entry.name !== ".env.example")
      )
        continue;
      const rel = path.join(relative, entry.name);
      if (entry.isDirectory()) visit(rel);
      else if (allowFile.test(entry.name) || entry.name === ".env.example")
        archive.addFile(
          "campus-sync/" + rel,
          fs.readFileSync(path.join(root, rel)),
        );
    }
  }
  visit("client");
  visit("server");
  if (fs.existsSync(path.join(root, "references")))
    for (const f of fs
      .readdirSync(path.join(root, "references"))
      .filter((n) => n.endsWith(".pdf")))
      archive.addFile(
        "campus-sync/references/" + f,
        fs.readFileSync(path.join(root, "references", f)),
      );
  const readme = fs.existsSync(path.join(root, "PROJECT_GUIDE.md"))
    ? "PROJECT_GUIDE.md"
    : "README.md";
  archive.addFile(
    "campus-sync/README.md",
    fs.readFileSync(path.join(root, readme)),
  );
  for (const f of ["REQUIREMENTS.md", "TESTING.md"])
    if (fs.existsSync(path.join(root, f)))
      archive.addFile("campus-sync/" + f, fs.readFileSync(path.join(root, f)));
  const paths = archive
    .getEntries()
    .map((entry) => entry.entryName)
    .sort();
  archive.addFile(
    "campus-sync/FILES.txt",
    Buffer.from(
      "Campus Sync — complete project file paths\n\n" + paths.join("\n") + "\n",
    ),
  );
  return archive.toBuffer();
}
