# Launch readiness notes

This record is a point-in-time development audit, not approval to launch or change production data.

## Catalogue recovery

The previous read-only Atlas inspection found no documents in `panditji.products`; a matching category ID provided strong, but not direct URI-level, evidence that this is the production database. It is unknown whether records were removed or never migrated. The production API could not be reached during the 17 December 2026 check. See `scratch/PRODUCT-REVIEW.md` for the earlier local record snapshot and `PRODUCT-MIGRATION-PLAN.md` for the migration safety requirements. Prices, stock, authenticity and image rights are not approved. The Hanuman candidate includes an unrelated image and requires further review. Existing local image paths are not deployed as persistent images. Do not migrate the discountPrice values without owner verification: they are rupee selling-price overrides.

## Services and previews

Vercel project inspection on 17 December confirmed the GitHub production source as `YASH7080192/e-commers_web_2`, production branch `main`. The environment variable name listing included MongoDB credentials for both production and preview, and did not list Cloudinary, Razorpay or SMTP variables. Values were not retrieved. A normal preview is therefore not verified isolated and must not be used for fixture-creating tests. Establish a separate preview project or verified preview-only test database, test-mode payment credentials, and restricted storage before creating a functional preview. Never pull the production environment into a QA workspace. Confirm access controls, backups and restore procedures before catalog migration or release.

## QA completed on 17 December 2026

Six explicitly opted-in MongoDB integration tests passed against isolated localhost QA databases: COD order, products, custom requests, private images, private product artwork and catalogue migration. The default suite previously passed 24 tests with these six skipped; those six were then run separately. An isolated browser journey passed registration, search, variants, authenticated wishlist, cart, COD checkout, stock decrement, admin status updates, tracking and private artwork upload. Screenshots in `scratch/launch-visual/` contain synthetic QA data and are not production catalogue examples. No real payment or production record was changed.

## Before production release

1. Verify the active production database and any available backup in read-only mode, and test restoration in isolation.
2. Obtain owner approval of genuine products, artwork rights, print-ready originals, prices, stock, category assignments and discounts. Keep Hanuman on hold until its authenticity is confirmed.
3. Review and implement an independently audited production migration approach; the existing utility intentionally refuses production writes. Obtain explicit permission before any insertion or publishing.
4. Configure and verify authorized persistent image storage, payment test mode and notification delivery. Test actual provider flows with test credentials only.
5. Verify a fully isolated staging preview, run the complete customer and admin journey, and validate desktop/mobile layouts and accessibility.
6. Review the final changes and deployment/rollback plan, then obtain explicit production deployment approval. Verify the deployed site and public API without placing a real order.

## Follow-up on 24 December 2026

The public production product API returned zero products, while the categories endpoint returned one active category and the health endpoint was reachable. The public configuration reported database-backed image uploads. This does not establish whether unpublished products exist, whether the MongoDB connection still targets the earlier inspected database, or why its catalogue is empty. No production data was changed.

Checkout retries now reject reuse of an idempotency key with different item, address, email, coupon or payment details. A local isolated MongoDB integration test verified matching retries, mismatched details, stock handling and cancellation. The default test suite passed 25 tests with six opt-in integration tests skipped; the checkout integration was run separately. A production build passed. This does not certify provider reconciliation, transactional inventory safety, or production readiness.

## Follow-up on 29 December 2026

The public products API still reported zero published products; this does not establish whether unpublished records exist. The catalogue query now filters and sorts using the same rupee selling-price override rule used at checkout, and applies size, stock and price to the same variant. Catalogue cards select a matching variant for the active filters or price ordering. Isolated MongoDB tests covered discounted prices, option combinations, stock, sorting and product management. A browser check with mocked test products verified the selected size and displayed price at 375px and 1440px. The production build passed and the default suite passed 25 tests with seven opt-in integration tests skipped; product management and pricing were run separately against isolated QA data. No production records were changed.

## Isolated visual preview

The explicitly authorized separate Vercel project `panditji-isolated-staging` has a deployment at https://panditji-isolated-staging.vercel.app/. The first deployment is classified as production **inside that separate project**, not in the live shop project. Vercel Authentication is enabled for all deployments; an unauthenticated request redirected to Vercel sign-in. The deployment contains a clearly labelled visual-only build with an API stub returning 503, and the staging environment list contains no MongoDB, Cloudinary, Razorpay or SMTP variables. The stub was checked locally, but the authenticated hosted pages have not yet been inspected in a browser. There is no hosted staging database or working checkout in this preview. Its isolated build source is under `scratch/isolated-preview-src`; it is not a production release artifact.

To create a functional staging environment, provision a separate database and least-privilege test credentials, test-only provider accounts and restricted storage, then verify that every environment target references those resources. The live project and its environment variables must remain untouched. Do not seed any genuine products without catalogue approval, and do not deploy to the live project without separate deployment approval. Backup and restore capability, provider behavior, and production database identity still require verification.

The visual-only frontend was built and rendered locally at 375, 768, 1024 and 1440 pixels with network access restricted to the local test server. A hero copy/image overlap at tablet and laptop widths was fixed; the checks found no horizontal overflow or uncaught page errors on the tested homepage. These screenshots and checks are local and do not verify the authenticated hosted deployment.

Production launch remains blocked by order consistency: order creation, stock reservation and coupon usage are not transactional. A fault-injection test on an isolated local database reproduced a coupon-save failure that restored stock even though an order was already saved. The handler now keeps stock reserved when the order is known to have been saved, and the fault-injection test and existing COD checkout/cancellation integration test passed. This is a partial safeguard: ambiguous write failures, coupon accounting, concurrency and cancellation still need a transaction-capable staging database and failure-injection tests before real orders can be handled safely.
