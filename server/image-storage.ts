export type ProductImageStorage = 'cloud' | 'local' | 'database';

export function getProductImageStorage(env: NodeJS.ProcessEnv = process.env): {
  imageUploadsEnabled: boolean;
  imageUploadStorage: ProductImageStorage;
} {
  const cloudConfigured = Boolean(
    env.CLOUDINARY_CLOUD_NAME &&
    env.CLOUDINARY_API_KEY &&
    env.CLOUDINARY_API_SECRET,
  );
  if (cloudConfigured) return { imageUploadsEnabled: true, imageUploadStorage: 'cloud' };
  if (env.VERCEL) return { imageUploadsEnabled: true, imageUploadStorage: 'database' };
  return { imageUploadsEnabled: true, imageUploadStorage: 'local' };
}
