// Read only: explicitly refuse any database other than the configured localhost shop.
require('dotenv').config({ quiet: true });
const { MongoClient } = require('mongodb');
const fs = require('node:fs');
const path = require('node:path');
const uri = process.env.MONGODB_URI || '';
if (!/^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::27017)?\/[a-zA-Z0-9_-]+(?:\?.*)?$/.test(uri)) {
  throw new Error('Refusing a non-local database');
}
(async () => {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const products = await client.db().collection('products').find({}, { projection: { name: 1, slug: 1, description: 1, category: 1, images: 1, variants: 1, active: 1, inventoryVerified: 1, sku: 1, createdAt: 1, updatedAt: 1 } }).sort({name: 1}).toArray();
    console.log(JSON.stringify(products.map(p => ({
      name: p.name, slug: p.slug, description: p.description, category: p.category, active: p.active, inventoryVerified: p.inventoryVerified, sku: p.sku, createdAt: p.createdAt, updatedAt: p.updatedAt,
      images: (p.images || []).map(image => ({ reference: image, fileExists: image.startsWith('/uploads/products/') && fs.existsSync(path.join(process.cwd(), image.slice(1))) })),
      variants: (p.variants || []).map(v => ({size: v.size, paperQuality: v.paperQuality, finish: v.finish, frame: v.frame, price: v.price, originalPrice: v.originalPrice, stock: v.stock, sku: v.sku, active: v.active}))
    })), null, 2));
  } finally { await client.close(); }
})().catch(error => { console.error('Local catalogue read failed:', error.name); process.exitCode = 1; });
