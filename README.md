# Pandit Ji Poster Wali

An in-progress online storefront and shop management app for Pandit Ji Poster Wali in Connaught Place, Delhi. It is built with React and TypeScript, a Vite frontend, an Express API, and MongoDB through Mongoose. This repository contains ongoing development work and is not a finished or production-ready store.

## Current features

- Responsive customer storefront with product catalogue, size and price variants, cart, checkout, account pages, order tracking, reviews, and wishlist support.
- COD checkout and optional Razorpay integration, with server-side price and stock validation.
- Admin pages and APIs for products, categories, orders, customers, reviews, settings, and offline sales.
- Custom poster request flow: customer brief and reference photo upload, private original-image storage, admin review and quotation, customer approval or change request, and conversion to an order.
- Optional email and WhatsApp notifications when the relevant service credentials are configured.

Some customer and operational flows remain incomplete. See the delivery boundary section before planning a public launch.

## Technology

- React 19, TypeScript, React Router, Vite, Tailwind CSS
- Node.js, Express 5, Mongoose, MongoDB
- JWT authentication, Multer uploads, optional Cloudinary, Razorpay, SMTP, and WhatsApp Cloud API

## Local setup

Requirements: Node.js 22.12+ and npm, plus a MongoDB database (local or Atlas). The private-artwork image validator requires Node.js 22 or newer.

1. Clone the repository and enter its folder.
2. Copy `.env.example` to `.env` and set `MONGODB_URI`, a random `JWT_SECRET` (32+ characters), `ADMIN_EMAIL`, and a strong `ADMIN_PASSWORD`. Keep `.env` private; it is ignored by Git.
3. Install dependencies with `npm install`.
4. Create an administrator with `npm run seed:admin` if the database does not already have one. This command writes to the configured database.
5. Start frontend and API with `npm run dev`.
6. Open `http://localhost:5173`; the API health endpoint is `http://localhost:4000/api/health`.

The server does not add sample categories or products on startup. `npm run seed:catalog` is an explicit command that inserts starter catalogue data into the configured database; do not run it unless you intentionally want sample records and have checked which database `.env` points to. Never run it against the shop database for this project audit.

### Product publication and catalogue diagnostics

In Admin → Products, save incomplete records as drafts. Before publishing, verify the genuine product photos, active category, variant details, selling prices, and current stock, then choose **Verify & publish**. Products appear in the customer catalogue only when active, inventory-verified, and configured with at least one active variant. Published variants with zero stock remain visible but cannot be purchased.

Run `npm run diagnose:catalog` to print a read-only summary and the reasons products are excluded from the storefront. It reads `MONGODB_URI` from the configured environment and never changes records. Its output includes product identifiers and public catalogue names/slugs only; it does not print database credentials or customer information. Confirm the selected database is appropriate before running the diagnostic.

On Vercel, product image uploads use Cloudinary when all three Cloudinary credentials are configured; otherwise they use a separate public MongoDB GridFS bucket. Uploads are limited to 4 MB per image. Existing `/uploads/products/` paths reference local files and must be re-uploaded or migrated before they can work on serverless hosting. No existing product records are changed automatically.

## Environment and file storage  

- `.env.example` documents configuration names; fill actual credentials only in the ignored `.env` file or deployment environment.
- Product uploads under `uploads/` are ignored. Back them up and deploy them separately if the shop uses local image storage.
- On Vercel, new customer reference photos and previews are stored in a separate private MongoDB GridFS bucket and served only through authorized endpoints. Outside Vercel, they remain in the sibling `.panditji-private-custom-requests` directory by default; `CUSTOM_REQUEST_STORAGE=gridfs` opts into database storage and `CUSTOM_REQUEST_UPLOAD_DIR` selects the local directory. Existing local files are not automatically migrated. Keep database access restricted, back up both GridFS buckets and do not publish or commit private files.
- Cloudinary, Razorpay, SMTP, and WhatsApp integrations are optional. A notification is not reported as sent unless its integration is configured and succeeds.

## Build and tests

The build command explicitly selects production mode even when a local `.env` sets `NODE_ENV=development`. Development commands retain their own environment.

```sh
npm run build
npm test
```

`npm test` runs the default Node test suite. Database integration tests require explicit opt-in and a disposable QA database:

```sh
RUN_ORDER_INTEGRATION=true npm run test:integration
RUN_PRODUCT_INTEGRATION=true npm run test:products:integration
RUN_CUSTOM_INTEGRATION=true npm run test:custom:integration
```

Point `MONGODB_URI` at a dedicated local QA database before running integration tests. The order test requires a local database whose name starts with `pjpw_order_qa_`; the product and custom tests similarly require `pjpw_product_qa_` and `pjpw_custom_qa_`. These tests create temporary test records. Never use a shop database for tests. Verify each integration test's required environment flag in its test file before running it.

## Delivery boundary

This is an active project, not a production-ready service. Work still needed includes completing and reviewing customer account flows, email verification and password recovery, payment failure and stock handling, provider-backed delivery, real product imagery and prices, policy text, security review, monitoring, backups, and mobile-device QA. Before launch, configure production services and credentials, review data handling and payment behavior, and test the full order lifecycle in a safe environment.

## Security and GitHub

Never commit `.env`, credentials, database exports, customer uploads, or private design files. `.gitignore` excludes environment files, build output, dependency folders, uploads, private custom-request files, and QA screenshots. Review `git status` and staged changes before committing or pushing.
