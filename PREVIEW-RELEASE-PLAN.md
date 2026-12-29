# Preview and release plan — 24 December 2026

This plan does not authorize a production deployment or catalogue changes. The current branch is `codex/premium-storefront-redesign`; the last recorded Vercel inspection identified a different production source repository (`YASH7080192/e-commers_web_2`, branch `main`). Reconfirm the project, repository, branch, and production deployment before any release.

## Isolated preview

1. Establish a separate, access-restricted Vercel preview project and a dedicated test-only MongoDB database and database user. Confirm the preview connection string points to that database and has no access to the shop database. Do not use the existing project's preview environment until isolation is independently verified.
2. Configure a fresh preview-only JWT secret; segregate all public and private image storage. Disable real email, WhatsApp and payment integrations or use explicitly identified provider test accounts. Do not copy production secrets or customer data. Use synthetic catalogue and customer records only in this isolated preview.
3. Verify Vercel project protection and access controls, build from the reviewed commit, and check environment variable *names and targets* without printing values. Record the preview URL, commit, environment, and access restrictions. The current execution environment could not reach Vercel or the public production API, so this preview has not yet been created or verified.
4. In the preview, repeat customer, admin, responsive, private-image, COD and provider-test journeys. Confirm online-payment reconciliation and provider callbacks before enabling online payments. A simulated browser handler is not proof of provider integration or settlement behavior.

## Production prerequisites

- Re-establish read-only access and verify the actual production MongoDB identity, health, backup and restore. The previous audit found an empty candidate catalogue; current production connectivity and catalogue state could not be verified from this environment.
- Obtain explicit confirmation of genuine catalogue items, image rights, print readiness, prices, stock, and categories. Review `PRODUCT-MIGRATION-PLAN.md`; do not run its QA-only write commands against production. Product creation and publication require separate approval.
- Verify authorized Cloudinary or persistent MongoDB image storage, private-file access, SMTP/account recovery, and payment test-mode configuration. Local environment files do not configure Cloudinary or Razorpay. No provider account has been verified in this run.
- Review shipping, return, privacy and sales terms with the shop. Confirm administrator recovery, monitoring and tested backup/restore, and independently review payment failure and stock-reconciliation behavior.

## Approval and release

Present the exact tested commit, preview results, target Vercel project and domain, environment changes, verified provider settings, and any separately approved catalogue migration for explicit production approval. Deploy only after that approval. Verify public routes and API read-only after release; do not place a real order or payment. If a code release fails, redeploy the previously verified deployment. Do not delete or overwrite customer, order, catalogue, or image data as a rollback shortcut.

## Isolated Vercel project preparation — 29 December 2026

Created the separate Vercel project `panditji-isolated-staging` (project ID `prj_vZsQfCNF0jl8xnLJdCFoBZBWIURJ`), configured Vite with `npm run build` and `dist`, and verified Standard Vercel Authentication protection. A new sensitive `JWT_SECRET` exists only in its Preview environment; no production variables or production project settings were changed. No deployment has been made. No staging MongoDB URI, Cloudinary or Razorpay credentials have been configured. The MongoDB Atlas browser displayed the signed-in project overview title, but browser state capture timed out twice and database isolation and backup status could not be inspected.

Vercel's current documentation says the first deployment of a new project is always assigned the Production environment, even for `--target=preview`. The owner has forbidden production deployments without approval. Do not attempt a first deployment of this new project without resolving that boundary; do not deliberately fail or cancel a deployment to evade it. An alternative is a genuinely isolated preview branch on an existing project, but it must override every sensitive preview variable with safe staging values and have no access to production data. Check actual protections and environment targets without retrieving unrelated secrets before use.
