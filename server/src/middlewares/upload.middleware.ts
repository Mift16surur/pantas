import multer from 'multer';

const imageMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const excelMimeTypes = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
];

export const uploadPhotosMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per foto
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    if (imageMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format file harus berupa gambar (JPG, PNG, atau WEBP)'));
    }
  },
});

export const uploadExcelMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const isExcelExt = /\.(xlsx|xls|csv)$/i.test(file.originalname);
    if (excelMimeTypes.includes(file.mimetype) || isExcelExt) {
      cb(null, true);
    } else {
      cb(new Error('Format file harus berupa Excel (.xlsx, .xls) atau CSV'));
    }
  },
});
