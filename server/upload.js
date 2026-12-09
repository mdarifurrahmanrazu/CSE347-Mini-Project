import multer from "multer";
// The document service validates the actual file bytes before private storage.
export const noteImages = multer({
  storage: multer.memoryStorage(),
  limits: { files: 8, fileSize: 3500000, fields: 16, fieldSize: 10000 },
  fileFilter(req, file, callback) {
    if (
      (file.fieldname === "pdf" &&
        (file.mimetype === "application/pdf" ||
          (file.mimetype === "application/octet-stream" &&
            /\.pdf$/i.test(file.originalname)))) ||
      (file.fieldname === "images" &&
        ["image/jpeg", "image/png"].includes(file.mimetype))
    )
      return callback(null, true);
    callback(
      Object.assign(
        new Error("Choose one PDF document or JPEG/PNG note images."),
        {
          status: 400,
        },
      ),
    );
  },
}).fields([
  { name: "pdf", maxCount: 1 },
  { name: "images", maxCount: 8 },
]);
