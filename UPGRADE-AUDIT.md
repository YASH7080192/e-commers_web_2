# Upgrade audit and implementation plan

This is an initial source review, not a production certification. Preserve the configured database and private uploads; do not seed or run integration tests against a shop database.

## Findings
- Public products require `active`, `inventoryVerified`, and an active in-stock variant. Categories require `active`. These conditions can explain missing records, but the live database and image URLs have not been inspected.
- The storefront fetches only the first 100 products and filters them in the browser. Large catalogues, direct product links, filtering and pagination need a server-backed redesign.
- The home featured section previously included products that were not marked featured. It now checks the featured flag.
- Category images and order are supported by the model but were not editable through the category UI. The UI now supports image URLs or existing local product image paths, ordering, descriptions and visibility. Category names remain unchanged because products reference them by name.
- Local product images require persistent storage; serverless deployment requires configured Cloudinary. Custom request images use separate private storage.
- Authentication, payment, stock, order lifecycle, notifications, returns, POS and admin features exist in varying degrees of completion. They require a full safety review and integration testing before deployment. No live service or business data has been verified.

## Phases remaining
1. Audit every route, model, component, security boundary, and integration; map existing behavior and establish disposable test infrastructure.
2. Rework catalogue and product loading around paginated APIs; verify images, search, filters, featured items and admin workflows against genuine test records.
3. Build the responsive design system and redesign storefront, customer account, admin and POS using genuine configured content.
4. Complete authentication, checkout, payment verification and webhooks, stock concurrency, order transitions, returns and private custom requests with integration tests.
5. Finish notifications, operational settings, analytics and accessibility; test end-to-end using a disposable database and payment test credentials.
6. Conduct security, mobile, performance and deployment review; obtain real business content and production configuration before launch.

## Verification in this environment
- TypeScript frontend and server checks completed as part of `npm run build`; Vite then failed because esbuild could not read an ancestor directory in the sandbox.
- `npm test` failed before tests ran: Node reported `uv_os_get_passwd` / `ENOMEM` while loading tsx. Database integration tests were not run.

## Progress checklist (1 December 2026)

- **Implemented — Homepage refresh:** responsive layout, generated illustrative interior image, category covers with fallback, configured banner, real featured products and recently added products, custom request section, service information and footer. Product-backed sections are hidden when empty; no sales or reviews are invented. Browser visual QA remains blocked.
- **Implemented — Header search:** desktop and mobile search with API product and category suggestions. Search still requires live API and database verification.
- **Implemented — Catalogue:** API-backed pagination, search, category, size, frame, maximum variant price, rating and sorting. Option suggestions come from the initial catalogue response. Discount-aware price filtering/sorting, full filter coverage, live database verification and mobile visual QA remain pending.
- **Implemented — Product and cart loading:** direct product detail fetch, cart item hydration by public product ID, quantity on product detail, and checkout blocking when an item is missing or its requested quantity exceeds stock. Full cart merge, error handling and checkout lifecycle still require review and integration tests.
- **Implemented — Routing and build:** unknown client routes display a not-found page; Vite uses `--configLoader runner` to avoid the sandbox config-loader access failure. Existing Vercel rewrite configuration was inspected; deployment was not tested.
- **Tested — Build and local HTTP:** `npm.cmd run build` succeeded after the homepage and catalogue phase. Vite development server returned HTTP 200 for `/`, `/search`, `/product/example` and the generated asset. These HTTP checks do not prove that client rendering, data or navigation works.
- **Tested — Default test suite:** outside the sandbox, two existing tests passed and three MongoDB integration tests were skipped. The two passing tests exercise standalone examples, not complete checkout or production payment routes.
- **Blocked — Visual/browser QA:** the browser access host was unavailable. Desktop, tablet, mobile, screenshots and browser console have not been checked.
- **Blocked — Database and payment integration QA:** no disposable QA database or test-mode gateway configuration was supplied or used. No production database or real payment was touched.
- **In Progress — Customer pages and shopping:** catalogue and cart improvements above; product, wishlist, account, checkout, orders, authentication, shipping, refunds and other pages require further implementation and end-to-end review.
- **In Progress — Admin:** category description, cover path, order and visibility editing were added previously. Other dashboard, inventory, banner, POS and reporting workflows need implementation and QA.
- **Pending — Security and operations:** full security review, concurrency and idempotency review, verified payment webhooks, notification preferences, monitoring, backup and deployment validation.

The sandboxed `npm.cmd test` failed at startup in `uv_os_get_passwd`; it passed outside the sandbox as described above. To run locally from the project folder: `npm.cmd run build` and `npm.cmd test`. Run integration suites only with a dedicated disposable QA database and their documented opt-in flags.

## Progress checklist — customer, cart and admin continuation

- **Implemented — Account:** profile name/phone editing, password change, account navigation and sign-out of all sessions. Password changes, resets and account sign-out increment a token version checked during authentication. Integration verification against a disposable database is pending.
- **Implemented — Product discovery:** same-category products and a browser-local recently viewed list with a clear-history control. Uses public product data; browser interaction and database tests remain pending.
- **Implemented — Cart:** on the cart page, local and server items are merged by product and variant; overlapping copies retain the larger quantity to make repeated sync idempotent. Cart updates, save-for-later and removals attempt to sync. Account cart clearing is attempted after successful order completion. Full synchronization across tabs, accounts, failure recovery and integration testing remain pending.
- **Implemented — Checkout safeguards:** frame is retained in order and POS validation; an existing pending Razorpay order returns its payment details for retry, and the client does not treat an unverified online payment as completed. Closing the payment window no longer releases stock based on the browser alone. Client-reported failure and cancellation of pending online payments require shop assistance until provider reconciliation is implemented. Payment verification requires a configured secret and validates the HMAC format.
- **Implemented — Admin interface:** the existing admin sidebar and dashboard are connected to admin routes, sales report download uses bearer authentication, and POS includes frame selection data, search, current inventory refresh and zero shipping on in-store orders. Visual, authorization and transaction integration tests remain pending.
- **Tested — Build and unit/HTTP checks:** `npm.cmd run build` passed; `npm.cmd test` passed 8 tests with 3 integration tests skipped. New tests exercise actual cart merge/payload logic, HMAC verification, role middleware, and anonymous HTTP rejection. These do not verify real order, payment, stock or MongoDB behavior.
- **Blocked — End-to-end and visual checks:** no disposable MongoDB QA environment, Razorpay test credentials or browser host was available. Never use the real shop database for the integration tests.
- **Pending — Production payment and inventory safety:** implement and verify provider-signed webhooks, payment reconciliation, race-safe transitions and stock restoration, crash-safe transactions, duplicate order handling, coupon concurrency and full online/offline inventory tests before processing live payments. Pending online orders may retain reserved stock and need manual provider reconciliation.
- **Pending — Remaining scope:** comprehensive customer and admin UI, wishlist/account cart synchronization, billing address, complete custom poster workflow, analytics, reporting and audit logs, security review, accessibility/mobile QA and full integration suite.

For local browser QA, start a disposable local MongoDB and use a dedicated QA database; in PowerShell set `$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/panditji_qa'` and `$env:JWT_SECRET` to a new random value of at least 32 characters, then run `npm.cmd run dev` from the project directory and open `http://localhost:5173`. Do not point this test at shop data. Use only Razorpay test credentials for payment QA, and do not seed sample records into a real database.

## Progress checklist — production catalogue and durable image storage

- **Tested — Live read-only endpoints:** the production homepage, `/api/health`, `/api/categories`, `/api/products` and `/api/store-config` returned HTTP 200. The public catalogue returned zero products across default, newest and `inStock=false` requests; one active category was returned. The live storage status reported image uploads unavailable. These observations do not reveal whether production contains unpublished products or an empty products collection.
- **Tested — Local configuration and catalogue:** the configured local database is a local MongoDB. A read-only diagnostic found 11 products, 3 visible and 8 unverified/missing images. A local read-only HTTP smoke check returned 3 catalogue records and HTTP 200 for each of their product detail and local image requests. No claim is made that these are genuine or should be copied to production.
- **Tested — GitHub:** the authenticated GitHub connector identifies the account as the repository owner; `git ls-remote origin HEAD` matched local HEAD `a5416161b800e7271d16c59b1e19a8528a9678a0` before this work. The live deploy commit could not be confirmed from available hosting metadata. No Vercel CLI auth, token or linked project was available.
- **Implemented — Product image storage:** on Vercel, product uploads use Cloudinary when configured or a separate public MongoDB GridFS bucket otherwise; category cover uploads use the same authenticated upload API. Public images use `/api/media/…`. Uploads are limited to 4 MB per image. Existing local product-image paths are not migrated automatically.
- **Implemented — Private customer images:** new Vercel custom-request originals and previews use a distinct private GridFS bucket and remain available only through the existing authorized endpoints. Local legacy file references remain readable where their original filesystem exists. Existing local private images are not migrated automatically.
- **Tested — Dedicated QA database:** a test-only admin and image fixtures were created in a separate local QA database, then only those test records/images were removed. Authenticated upload, public image retrieval after reconnect, and denial of private image access through the public image endpoint passed. No real payment or production record mutation occurred.
- **Implemented — Admin catalogue diagnostics:** authenticated counts of visible, inactive, unverified, missing-variant and missing-image records appear in product administration. Counts overlap and do not publish or alter any record.
- **Implemented — Error and operations:** an unavailable category no longer displays a misleading zero-result page, and serverless database initialization logs avoid printing raw exception contents. README describes the new storage and migration boundaries.
- **Blocked — Production:** Vercel account/project access and production database visibility were not available, so the precise reason for zero live products, actual Cloudinary credentials, backup coverage, deployment identity and production write permissions remain unverified. Approval is required before any production deployment or irreversible database operation.
- **Blocked — Browser QA:** the browser access host was unavailable; screenshots, responsive layouts, browser console and complete shopping journeys remain unverified.
- **Pending — Production readiness:** review provider-signed payment webhooks, payment reconciliation, duplicate checkout and stock concurrency, authenticated admin and checkout journeys, genuine product/image migration and deployment preview with a disposable QA database before production use.
- **Tested — Current changes:** the default suite passed 15 tests with 4 integration tests skipped. The explicitly enabled isolated GridFS/API test passed separately, including public upload, reconnection, private-bucket isolation and admin diagnostics. Full COD/order, product and custom-request database flows remain untested here. The main Vite asset exceeds its chunk-size warning threshold; build success does not validate browser behavior.

## Checkout and access follow-up

- **Implemented — Checkout:** successful COD checkout now clears the saved account cart through the same path as online checkout. The online delivery estimate now uses the subtotal after both coupon and online discounts, matching server calculation.
- **Implemented and tested — Payment retry:** repeating a valid verification for the same already-paid Razorpay payment succeeds; invalid signatures, mismatched payments and non-pending closed orders are rejected. The test uses mocked records and a test-only HMAC secret; it does not contact Razorpay or create a sale. Gateway reconciliation, webhook handling and live payment verification remain untested.
- **Tested — Access:** the official Vercel CLI is available but reported the session logged out. The project remains unlinked and its environment, production database and preview configuration remain unverified.
- **Tested — Current automated suite:** 16 tests passed, with 4 integration tests skipped by default; the isolated GridFS test above was run separately. Browser QA remains blocked.
- **Implemented and tested — Sales export:** CSV cells neutralize spreadsheet formula prefixes. The existing authorized admin download delays revoking its temporary URL. CSV escaping was tested independently; download behavior still requires browser QA.

## Safety follow-up — 2 December 2026

- **Implemented and tested — Integration guard:** the order integration test now requires an explicitly enabled, local database named `pjpw_order_qa_*`, matching the isolation safeguards on the product and custom tests. A simulated ordinary local database URI was rejected by the guard and the test skipped without connecting. The fixture-creating integration test itself was not run.
- **Implemented and tested — Pagination:** catalogue and paginated admin APIs normalize non-finite, fractional and excessive page parameters before MongoDB queries. Unit and mocked public HTTP tests passed, as did the production build. Browser and real database pagination verification remain pending.
- **Observed — Live status:** the public store configuration now reports database image uploads enabled, while the public product count remains zero. The cause of the empty live catalogue and the deployed commit have not been independently verified through Vercel.
- **Implemented and tested — Admin search:** customer and order search treat punctuation as literal text and bound query length, avoiding malformed or expensive user-supplied regular expressions. The search helper's punctuation and length tests passed.
- **Tested — Default suite:** 19 tests passed and 4 fixture-creating integration tests were skipped. The additional admin-search test also passed separately.
- **Implemented — Preview upload boundary:** `.vercelignore` limits CLI deployment uploads to build source and excludes local environment files, uploads, screenshots and scratch data. `.vercel/` project metadata is ignored by Git. A dry-run file audit and preview deployment still require Vercel authentication.
- **Tested — Ignore rules:** a temporary Git-compatible pattern check excluded `.env`, uploads and scratch data while allowing application source, public art and package metadata. Vercel's own dry run did not complete while signed out, so this is not yet a verification of the CLI upload list.

## Follow-up — browser QA and production build

- **Tested — Vercel metadata:** the linked production project has a MongoDB variable marked sensitive; its value is not retrievable after saving. Cloudinary and Razorpay variables were not present in the listed production configuration. The live catalogue still returned zero products. The reason and whether genuine products exist in that database remain unknown until authorized admin or database access is available.
- **Tested — Isolated preview:** Vercel's authenticated dry run confirmed the upload list contained application source but excluded `.env`, local uploads and the local archive. An isolated visual preview was deployed with its API intentionally disabled so it cannot connect to production or process orders. It is not a functional shopping preview.
- **Implemented and tested — Production bundle:** the build selects production mode even when local `NODE_ENV` is set to development. The main bundle fell from approximately 627 KB to 334 KB, and the chunk-size warning disappeared. Browser loading and automated tests passed against the new build.
- **Implemented and tested — Responsive header:** fixed mobile brand text overlapping search controls. Playwright verified the header and menu at widths of 320, 360 and 390 px and inspected homepage, shop and custom-poster navigation at desktop, tablet and mobile sizes. No horizontal page overflow or uncaught page errors were observed in those checks.
- **Tested — Local QA authentication:** an isolated localhost MongoDB and a local-only server with payment and notification providers disabled were used for registration, login, customer/admin authorization, empty-order rejection, cart and wishlist routes, and read-only admin routes. Temporary QA admin credentials were removed. No real payment, product, order or production record was created.
- **Tested — Automated suite:** 20 tests passed, 4 integration tests were skipped by default, and the separate isolated private/public image integration test passed. Full product, real checkout, payment provider, order lifecycle and inventory integration tests remain pending.

## Deployment preparation — 2 December 2026

- **Ready for visual review only:** preview `pandit-ji-poster-store-cors19tjq-yashwant-giris-projects.vercel.app` was built from commit `3067978` in a separate source copy. Its API was replaced with a 503 response before deployment; it has no functional checkout or catalogue. Vercel reports preview environment, ready status, no production URL and authentication protection. The unauthenticated URL redirects to Vercel sign-in; preview browser QA is therefore still pending.
- **Source control:** the reviewed changes are committed locally. The branch was not pushed, since an automatic production deployment could be triggered.
- **Production release is blocked:** determine the actual catalogue state through authorized read-only admin or database access, verify genuine product data and storage, and complete isolated payment/order/inventory tests before treating this as production-ready. Existing administrator credentials failed, and the production sensitive database variable cannot be retrieved from Vercel.
- **Release sequence when blockers are cleared:** verify the final commit and tests; confirm backup and rollback arrangements and the actual production environment without exposing secrets; obtain explicit production deployment approval; deploy; then use read-only live checks for the homepage, catalogue and public images and carefully authorized checks of customer/admin functions. Never use a real payment for verification.

## Isolated integration follow-up

- All four opt-in integrations passed against separate localhost-only QA databases with external payment and notification providers disabled: product/image management, COD checkout and inventory, custom request through order, and public/private image persistence. The product test was corrected to check that a product remains in stock while any active variant has stock, and is excluded when both variants are sold out.
- The default suite passed 20 tests, with these four opt-in integrations skipped there by design; the production build also passed. These results do not verify real Razorpay test payments or the production database.
- **Implemented and browser-tested — Wishlist:** product cards, product detail and the wishlist page now share the same state. Signed-in updates call the account API; guest selections remain in browser storage. Existing local catalogue records were used read-only to test guest add, reload and removal at desktop, tablet and mobile widths. Account API success and failure behavior was simulated in the browser; a real authenticated product-backed wishlist remains unverified.
