import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../server/db.js';
import { Product } from '../server/models.js';
import { getCatalogStatus } from '../server/catalog-status.js';

async function run() {
  try {
    await connectDatabase();
    const products = await Product.find({})
      .select('_id name slug active inventoryVerified images variants')
      .lean();
    const rows = products.map((product: any) => ({
      product,
      catalog: getCatalogStatus(product),
    }));

    console.log(JSON.stringify({
      readOnly: true,
      summary: {
        totalProducts: products.length,
        activeProducts: products.filter((product: any) => product.active === true).length,
        verifiedProducts: products.filter((product: any) => product.inventoryVerified === true).length,
        productsWithActiveVariants: rows.filter(row => row.product.variants?.some((variant: any) => variant.active !== false)).length,
        publishedProducts: rows.filter(row => row.catalog.visible).length,
        productsMissingImages: rows.filter(row => row.catalog.missingImages).length,
        outOfStockPublishedProducts: rows.filter(row => row.catalog.status === 'Out of stock').length,
      },
      excludedFromStorefront: rows
        .filter(row => !row.catalog.visible)
        .map(row => ({
          id: String(row.product._id),
          name: row.product.name,
          slug: row.product.slug,
          status: row.catalog.status,
          reasons: row.catalog.reasons,
          missingImages: row.catalog.missingImages,
        })),
    }, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

run().catch(error => {
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  console.error(`Catalogue diagnostic failed (${errorType}). Verify database access in the secure local environment.`);
  process.exitCode = 1;
});
