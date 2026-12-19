import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';

const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export interface UploadedPhotoResult {
  photoUrl: string;
  publicId: string | null;
}

export async function uploadTtdPhoto(
  buffer: Buffer,
  originalName: string,
  folder = 'pantas/ttd'
): Promise<UploadedPhotoResult> {
  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ width: 1280, crop: 'limit', quality: 'auto:good' }],
        },
        (error, result) => {
          if (error || !result) {
            return reject(error || new Error('Gagal mengunggah foto ke Cloudinary'));
          }
          resolve({
            photoUrl: result.secure_url,
            publicId: result.public_id,
          });
        }
      );
      uploadStream.end(buffer);
    });
  }

  // Fallback penyimpanan lokal jika Cloudinary belum dikonfigurasi
  const uploadDir = path.join(process.cwd(), 'uploads', 'ttd');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const ext = path.extname(originalName) || '.jpg';
  const safeName = `ttd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
  const filePath = path.join(uploadDir, safeName);
  fs.writeFileSync(filePath, buffer);

  const baseUrl = process.env.PUBLIC_SERVER_URL || `http://localhost:${process.env.PORT || 4000}`;
  return {
    photoUrl: `${baseUrl}/uploads/ttd/${safeName}`,
    publicId: `local:${safeName}`,
  };
}

export async function deleteTtdPhoto(publicId: string | null): Promise<void> {
  if (!publicId) return;

  if (publicId.startsWith('local:')) {
    const fileName = publicId.replace('local:', '');
    const filePath = path.join(process.cwd(), 'uploads', 'ttd', fileName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return;
  }

  if (isCloudinaryConfigured) {
    await cloudinary.uploader.destroy(publicId);
  }
}

export default cloudinary;
