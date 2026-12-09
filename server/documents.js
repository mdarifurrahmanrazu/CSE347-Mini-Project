import sharp from "sharp";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { id, fail } from "./core.js";
export async function storeNoteFiles(files, media) {
  const pdfFile = files?.pdf?.[0];
  if (!pdfFile) {
    const images = await storeImages(files?.images, media);
    return { images, pages: images.length };
  }
  if (files.images?.length)
    fail("Choose either a PDF or note images, not both.");
  if (pdfFile.size > 3500000) fail("Choose a PDF smaller than 3.5 MB.");
  if (pdfFile.buffer.subarray(0, 5).toString("ascii") !== "%PDF-")
    fail("This file is not a valid PDF.");
  let pages;
  try {
    const doc = await PDFDocument.load(pdfFile.buffer, {
      updateMetadata: false,
      throwOnInvalidObject: true,
    });
    pages = doc.getPageCount();
    if (!pages || pages > 500) fail("A note PDF must contain 1–500 pages.");
  } catch (e) {
    if (e.status) throw e;
    fail(
      "This PDF is damaged or password-protected. Choose an unlocked, readable PDF.",
    );
  }
  const sourcePdfKey = `${id("original")}.pdf`;
  await media.put(sourcePdfKey, pdfFile.buffer);
  return { images: [], pages, sourcePdfKey };
}
export async function readPdfPage(note, index, media) {
  const original = await PDFDocument.load(await media.get(note.sourcePdfKey));
  const single = await PDFDocument.create();
  const [page] = await single.copyPages(original, [index]);
  single.addPage(page);
  return Buffer.from(await single.save());
}
export async function storeImages(files, media) {
  if (!files?.length || files.length > 8)
    fail("Choose 1–8 JPEG or PNG note images.");
  if (files.some((file) => file.size > 2097152))
    fail("Each note image must be under 2 MB.");
  if (files.reduce((s, f) => s + f.size, 0) > 3500000)
    fail("The complete upload must be under 3.5 MB.");
  const keys = [];
  try {
    for (const file of files) {
      let image;
      try {
        image = sharp(file.buffer, { limitInputPixels: 16000000 });
        const m = await image.metadata();
        if (!["jpeg", "png"].includes(m.format))
          fail("Only valid JPEG and PNG files are accepted.");
      } catch {
        fail("Invalid image, or image exceeds 16 megapixels.");
      }
      const bytes = await image
        .rotate()
        .resize({
          width: 1500,
          height: 2000,
          fit: "inside",
          withoutEnlargement: true,
        })
        .flatten({ background: "#ffffff" })
        .jpeg({ quality: 85 })
        .toBuffer();
      const k = `${id("page")}.jpg`;
      await media.put(k, bytes);
      keys.push(k);
    }
    return keys;
  } catch (e) {
    await Promise.allSettled(keys.map((k) => media.remove(k)));
    throw e;
  }
}
export async function preview(n, media) {
  const b = await media.get(n.images[0]);
  return sharp(b)
    .resize({ width: 440, withoutEnlargement: true })
    .jpeg({ quality: 55 })
    .toBuffer();
}
export async function makePDF(n, media) {
  if (n.sourcePdfKey) return media.get(n.sourcePdfKey);
  const pdf = await PDFDocument.create();
  pdf.setTitle(n.title);
  pdf.setAuthor("Campus Sync • East West University");
  if (n.images.length) {
    for (const k of n.images) {
      const img = await pdf.embedJpg(Uint8Array.from(await media.get(k)));
      const page = pdf.addPage([595, 842]);
      const scale = Math.min(555 / img.width, 792 / img.height);
      page.drawImage(img, {
        x: (595 - img.width * scale) / 2,
        y: (842 - img.height * scale) / 2,
        width: img.width * scale,
        height: img.height * scale,
      });
    }
  } else {
    const regular = await pdf.embedFont(StandardFonts.Helvetica),
      bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const ascii = (s) => s.replace(/[^\x20-\x7E]/g, " ");
    for (const [i, part] of n.material.entries()) {
      const p = pdf.addPage([595, 842]);
      p.drawRectangle({
        x: 0,
        y: 745,
        width: 595,
        height: 97,
        color: rgb(0.9, 0.96, 0.94),
      });
      p.drawText("CAMPUS SYNC   /   COURSE NOTES", {
        x: 40,
        y: 805,
        size: 11,
        font: bold,
        color: rgb(0.08, 0.4, 0.36),
      });
      p.drawText(ascii(n.title), { x: 40, y: 769, size: 22, font: bold });
      p.drawText(`${n.course}   |   ${n.semester}   |   Section ${i + 1}`, {
        x: 40,
        y: 716,
        size: 10,
        font: regular,
      });
      p.drawText(ascii(part[0]), { x: 40, y: 665, size: 21, font: bold });
      let y = 625;
      for (const paragraph of part.slice(1)) {
        let line = "";
        for (const word of ascii(paragraph).split(" ")) {
          if (regular.widthOfTextAtSize(line + " " + word, 12) > 500) {
            p.drawText(line, { x: 40, y, size: 12, font: regular });
            y -= 20;
            line = "";
          }
          line += (line ? " " : "") + word;
        }
        p.drawText(line, { x: 40, y, size: 12, font: regular });
        y -= 46;
      }
      p.drawText(
        `East West University  /  Student learning resource                         ${i + 1} / ${n.material.length}`,
        { x: 40, y: 35, size: 10, font: regular },
      );
    }
  }
  return Buffer.from(await pdf.save());
}

// Prepare the real export before its release to the buyer.
export async function preparePurchasePDF(purchase, note, media) {
  const bytes = await makePDF(note, media);
  const key = `${id("export")}.pdf`;
  await media.put(key, bytes);
  Object.assign(purchase, {
    pdfKey: key,
    pdfBytes: bytes.length,
    pdfError: false,
  });
}
