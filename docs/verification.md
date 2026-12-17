# Verification record · December 17, 2026

The portfolio uses a local seed with 40 synthetic acquisition leads. Screenshots show the running web application backed by the NestJS API and PostgreSQL. No customer account or live provider was used.

| Check | Observed result |
| --- | --- |
| Clean dependencies | npm ci with lifecycle scripts disabled, followed by explicit Prisma client generation |
| Static checks | API and web TypeScript checks passed |
| Production compilation | NestJS and Next.js builds passed |
| API suite | 25 unit and 18 database integration tests passed, no skips |
| Browser workflows | Both Chromium workflows passed, no skips |
| Migration SQL | All four migrations executed in order on PGlite with PostGIS 3.7. Both GiST spatial indexes were present. |
| Dependency advisory scan | npm audit reported zero known findings for the updated lockfile |

## Reproduce the checks

Follow the README setup through seeding. Stop any running development servers before starting Playwright. Keep DATABASE_URL pointed to an isolated database. The integration suite creates test tenants and writes records. In PowerShell run:

```powershell
npm run typecheck
$env:RUN_INTEGRATION_TESTS = "true"
npm test
npx playwright install chromium
$env:RUN_E2E_TESTS = "true"
npm run test:e2e
npm run build
npm audit
```

The browser tests exercise manual intake, CSV persistence, discovery, property navigation and a mocked media upload. The integration suite covers cross-organization access, duplicate handling, webhook signatures and retries, role boundaries and production rejection of development authentication.

## Scope

The browser runner used a local Chromium executable. PostgreSQL 19 initialized via Prisma schema sync powered the API tests. The SQL migration check ran separately with a PostGIS extension. The Compose YAML parsed successfully. Running those exact images, live Clerk authentication, provider delivery and external infrastructure remain outside these results.

See the [project license](../LICENSE) for the terms that apply to this version. Check third-party notices when redistributing dependencies, especially caniuse-lite data, Lightning CSS and libvips binaries. Version overrides for build and configuration packages address advisory findings. Recheck them after upstream upgrades and rerun generation, tests and builds.
