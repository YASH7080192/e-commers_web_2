import 'dotenv/config';
const uri = process.env.MONGODB_URI || '';
if (!/^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::27017)?\/[a-zA-Z0-9_-]+(?:\?.*)?$/.test(uri)) throw new Error('Refusing non-local database');
process.env.MIGRATION_MONGODB_URI = uri;
process.argv = [process.execPath, 'scripts/catalogue-migration.mjs', '--manifest', 'scratch/proposed-catalogue.json'];
await import('../scripts/catalogue-migration.mjs');
