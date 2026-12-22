import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { MediaFile } from '../models/index.js';

const uploadToMongoFallback = async (file, folder) => {
  const doc = await MediaFile.create({
    filename: file.originalname || `upload_${Date.now()}.jpg`,
    contentType: file.mimetype || 'image/jpeg',
    size: file.size || file.buffer?.length || 0,
    folder,
    data: file.buffer,
  });

  return {
    url: `/api/public/media/${doc._id}`,
    publicId: `mongo:${doc._id}`,
    originalName: file.originalname,
  };
};

export const uploadBufferToStorage = async (file, folder = 'velora/general') => {
  if (isCloudinaryConfigured) {
    try {
      return await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: 'image',
            transformation: [{ quality: 'auto', fetch_format: 'auto' }],
          },
          (error, result) => {
            if (error) return reject(error);
            return resolve({
              url: result.secure_url,
              publicId: result.public_id,
              originalName: file.originalname,
            });
          }
        );
        stream.end(file.buffer);
      });
    } catch {
      // Fallback to MongoDB Atlas media storage if Cloudinary rejects credentials or is unreachable
      return uploadToMongoFallback(file, folder);
    }
  }

  return uploadToMongoFallback(file, folder);
};

export const deleteFromStorage = async (publicId) => {
  if (!publicId) return;
  if (publicId.startsWith('mongo:')) {
    const id = publicId.replace('mongo:', '');
    await MediaFile.findByIdAndDelete(id).catch(() => {});
    return;
  }
  if (isCloudinaryConfigured && !publicId.startsWith('local:')) {
    await cloudinary.uploader.destroy(publicId).catch(() => {});
  }
};
