import test from 'node:test';
import assert from 'node:assert/strict';
import { getProductImageStorage } from './image-storage.js';

test('Vercel requires configured Cloudinary for persistent product uploads', () => {
  assert.deepEqual(getProductImageStorage({ VERCEL: '1' } as NodeJS.ProcessEnv), {
    imageUploadsEnabled: false,
    imageUploadStorage: 'unavailable',
  });
  assert.deepEqual(getProductImageStorage({
    VERCEL: '1',
    CLOUDINARY_CLOUD_NAME: 'configured',
    CLOUDINARY_API_KEY: 'configured',
    CLOUDINARY_API_SECRET: 'configured',
  } as NodeJS.ProcessEnv), {
    imageUploadsEnabled: true,
    imageUploadStorage: 'cloud',
  });
});

test('local development can use local product image storage', () => {
  assert.deepEqual(getProductImageStorage({} as NodeJS.ProcessEnv), {
    imageUploadsEnabled: true,
    imageUploadStorage: 'local',
  });
});
