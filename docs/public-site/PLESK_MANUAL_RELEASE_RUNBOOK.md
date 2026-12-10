# ARNA corporate website — manual Plesk release runbook

**Scope:** Maale Arna Share Company public corporate website and its corporate publishing API only.  
**Deployment owner:** Owner-operated, manual Plesk deployment.  
**Production origins:** `www.maalearna.com.et`, `api.maalearna.com.et`.  
**Out of scope:** Finance, Shareholder, HR, ERP, workspace, portal and Admin subdomain deployment.

## Release boundaries

- GitHub Actions builds, tests and packages; it does not connect to Plesk or production.
- The Owner performs file upload, API deployment, migrations, seeding, editorial approval and publication through Plesk and the authenticated Admin Console.
- The corporate baseline seeder inserts only missing pages as drafts. It never approves or publishes.
- Do not run the seeder until the Owner confirms that the initial draft pages should be created.
- No unverified directors, licences, endorsements, partners, active projects, financial figures, phone numbers or email addresses may be added.
- Do not expose an unauthenticated web route or temporary public PHP script for Artisan commands.

## 1. Release evidence and preflight

Before production work, record:

- App PR and exact source SHA used to build the public artifact.
- API release SHA and exact-SHA Plesk archive `arna-api-plesk-<api-source-sha>` plus the standalone PHP 8.3 vendor artifact `arna-vendor-php83-<api-source-sha>`. Verify `RELEASE_SOURCE.txt`, `COMPOSER_LOCK_SHA256.txt`, `SHA256SUMS` and the origin-specific `SHA256SUMS.website` / `SHA256SUMS.api-public` manifests inside the artifacts.
- GitHub Actions run IDs and successful exact-SHA checks.
- The public artifact name `arna-public-site-plesk-<source-sha>`, `RELEASE_SOURCE.txt` and `SHA256SUMS`.
- Database backup timestamp, file backup location and verified rollback procedure.

Confirm in Plesk:

1. `www.maalearna.com.et` has the intended `httpdocs` document root and a valid HTTPS certificate.
2. The API subscription uses PHP 8.3 or later and the intended production database.
3. Plesk provides a safe PHP 8.3 CLI / Scheduled Tasks method for Laravel Artisan commands.
4. The production API origin remains `https://api.maalearna.com.et`; no client-side `VITE_*` value contains a secret.
5. The same release artifact will be used at both public origins.

Take a database backup and preserve the current API and public-site files before replacing anything.

## 2. Deploy the API first

The public website consumes the existing bilingual Corporate Site CMS API. The API already provides published-only page/content endpoints, protected Admin CMS endpoints, lifecycle/version checks, audit history and the idempotent eight-page baseline seeder. The companion API widget-contract PR adds regression coverage for metric and map payloads; it does not add a database migration.

If an approved API runtime release is part of this deployment:

1. Deploy the reviewed `arna-api-plesk-<api-source-sha>` archive through the supported Plesk deployment facility. Extract it into the Laravel **project root** — the directory containing `artisan`, `app/`, `arna_core/` and `public/` — not into the public document root. Keep the Plesk document root pointed at the Laravel `public/` directory. The archive contains Laravel source, production-only `vendor/`, generated package manifests, deployment notes and release checksums. The standalone `arna-vendor-php83-<api-source-sha>` artifact is available if the host requires a separate vendor upload. Do not install development dependencies.
2. Preserve `.env`, `storage`, uploads, logs and other environment-specific data.
3. Confirm the database connection points to the intended production database.
4. Run only the reviewed migrations through the Plesk PHP 8.3 command interface, with the Scheduled Task working directory set to the Laravel project root:

```sh
php artisan migrate --force
```

5. Verify migration status.
6. Through Plesk Scheduled Tasks with PHP 8.3, set the working directory to the Laravel project root and apply the narrow platform-admin CMS permission grant:

```sh
php artisan db:seed --class=CorporateSiteAdminRolePermissionSeeder --force
```

This idempotent seeder grants only `public-content.review` to the existing `platform_admin` role. It does not assign roles to users, grant the permission to `tenant_admin`, alter other role grants, or publish content. The existing administrator account must retain its `platform_admin` assignment and active tenant membership. Sign out and back in after the grant so the session refreshes its permission snapshot.

7. Verify API health and authenticated Admin Console access before restoring normal traffic. Confirm the Corporate Website and Public Content launchers appear for the platform administrator.

If the API runtime code and schema are already current, do not redeploy or rerun migrations solely because the frontend widget library changed. However, the new `CorporateSiteAdminRolePermissionSeeder` must exist in the deployed API source before the command can run. If production does not contain this class yet, deploy the reviewed API package that includes it; the targeted permission seeder is still required once if the existing `platform_admin` role lacks `public-content.review`.

## 3. Install the verified public-site artifact

The exact same `dist-public/` artifact must serve both:

- `https://www.maalearna.com.et/`
- `https://api.maalearna.com.et/` at the browser root and public deep links.

The API origin continues to serve Laravel for `/api/*`. Install the public Vue shell without replacing Laravel's entry point or rewrite rules.

### At www.maalearna.com.et

Verify `RELEASE_SOURCE.txt`, `SHA256SUMS` and `SHA256SUMS.website` in the downloaded artifact, then upload the **website files only** from `dist-public/` to the `httpdocs` document root:

- `index.html`
- `assets/`
- `logo.png` and favicon assets
- the static site's `.htaccess`

Keep `RELEASE_SOURCE.txt` and `SHA256SUMS` outside the public document root as release evidence; do not publish release metadata.

### At api.maalearna.com.et

Install the same `index.html`, `assets/`, logo, favicon and other public static assets into Laravel's `public/` document-root directory alongside Laravel's existing `index.php` and `.htaccess`. Keep the release manifest and checksums outside the document root.

**Do not copy the static site's `.htaccess` over Laravel's `.htaccess`. Do not overwrite Laravel's `public/index.php`.** Preserve the Laravel API routing and environment-specific files. The `/api/*` routes must continue to resolve to Laravel.

Verify the package's `RELEASE_SOURCE.txt` against the approved source SHA and check `SHA256SUMS.website` before and after copying to the www document root. For the API host, use `SHA256SUMS.api-public`, which excludes the API-owned `.htaccess`; verify the API static overlay without replacing Laravel's rewrite/security file. Keep all manifests outside both public document roots. Do not upload the repository, `node_modules`, development files or another app's build output.

Do not replace the workspace, shareholder portal, Admin or Finance document roots as part of this release.

## 4. Initialize the eight baseline pages — only after Owner authorization

The baseline set is:

1. Home
2. About
3. Vision, Mission and Values
4. Business Areas
5. Governance and Leadership
6. Community Responsibility
7. Public Disclosures
8. Contact

The seeder is idempotent and inserts only missing `page_key` records. It does not overwrite existing pages and leaves every inserted record in `draft` status.

After confirming the corporate page lifecycle migration is applied and after the Owner explicitly authorizes initial draft creation, use Plesk **Scheduled Tasks** with the site's PHP 8.3 CLI runtime and the Laravel project root as the working directory to run:

```sh
php artisan db:seed --class=CorporateSiteBaselineSeeder --force
```

Do not run this from an HTTP request, a temporary public script, SSH or an unapproved command runner. If Plesk cannot safely invoke the PHP 8.3 Artisan command, stop and use an approved hosting-provider method.

Verify the eight records in Admin Console. Existing page keys are intentionally preserved; if a page already exists, inspect it rather than expecting the seeder to replace it. The baseline seeder leaves `created_by` unset, so an authorized platform administrator can review and approve these system-seeded pages. For later user-authored drafts, the API prevents the author from approving their own version; use a different authorized reviewer.

## 5. Review, approve and publish

In the authenticated Admin Console, open **Corporate Website** and review each draft in both Amharic and English.

For each page:

1. Verify its localized title, slug, summary, body and section order.
2. Check all claims against authoritative company records. Keep unverified leadership, permits, projects, endorsements, financial values and contacts unpublished.
3. Use approved media only; ensure images have useful alternative text and external links use safe HTTPS destinations.
4. For metric widgets, publish only values supported by company records.
5. For the location map widget, enter verified latitude/longitude coordinates. The widget deliberately remains hidden when valid coordinates are absent; never guess coordinates.
6. Preview the Amharic and English versions using the shared public renderer.
7. Save the draft. A separate authorized reviewer approves it; publication is a separate explicit action.
8. Publish only after the page has been approved and the Owner/editorial reviewer has confirmed its public readiness.

The homepage must retain the permanent bilingual Community Responsibility section. Publishing a page does not imply that any editorial entries, projects or media are automatically approved.

## 6. Live acceptance

Verify from a clean browser session after the Owner's deployment and publication:

- `www.maalearna.com.et` and the browser root of `api.maalearna.com.et` render the same corporate website.
- Amharic is the default language; switching to English changes all visible content to English without mixed-language fallback labels.
- All eight published pages and their deep links resolve.
- The abstract ARNA visual system, responsive navigation, feature cards, metric widgets, approved media and verified map locations render correctly.
- Empty unpublished news/editorial feeds do not create blank sections.
- Draft, disabled and quarantined content remains private.
- Admin CMS access requires authentication and `public-content.review`.
- Approve/publish actions, optimistic version checks and audit history behave correctly.
- Forms submit to the API and show safe reference/status feedback.
- Mobile layouts, keyboard navigation, visible focus, reduced-motion behavior, image alternatives and form labels pass manual accessibility review.
- Browser console, network requests, Laravel logs and API health show no release-related failures.

Record actual URLs, date/time, browser/device, screenshots or logs, and PASS/FAIL/NOT RUN. Do not mark an unperformed check as passed.

## 7. Rollback

If a critical failure occurs:

1. Restore the prior public static files at both public origins from the pre-deployment backup.
2. Restore the prior API release files.
3. Restore the database only if a migration caused an unrecoverable schema/data problem, after assessing writes made since deployment.
4. Record the failure, restore point, affected data window and post-rollback health checks.

Do not assume schema rollback is safe after production writes. Prefer a reviewed forward fix where possible.

## 8. Release evidence record

Record the app and API merge SHAs, public artifact source SHA and checksum, GitHub run IDs, production backup timestamp, PHP version, migration result, whether the baseline seeder was run, page review/approval/publication outcomes, both live origins' language checks, accessibility checks and any deferred or failed acceptance item.

This runbook is manual operational guidance. It does not deploy, migrate, seed, approve or publish anything by itself.
