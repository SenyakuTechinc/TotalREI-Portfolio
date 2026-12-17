# TotalREI · Real estate acquisition CRM

A wholesale acquisitions team needs to decide which sellers to call, avoid contacting the same owner twice and keep each deal moving. TotalREI connects property research, lead intake, follow-up and offers in one workspace.

![Acquisition dashboard showing lead stages, follow-ups and estimated property values](docs/screenshots/dashboard.png)

*Local demo with synthetic records. Dollar amounts are sample property estimates, not revenue.*

## Explore a workflow

1. **Find a property.** Search by address or owner and open the property record. [Lead workspace](docs/screenshots/leads.png)
2. **Qualify the lead.** Check for duplicate addresses and review the seller's contact history before assigning follow-up. [Business rules and tests](apps/api/src/business)
3. **Review progress.** Compare lead stages on the [pipeline board](docs/screenshots/pipeline.png), then use [analytics](docs/screenshots/analytics.png) to see where prospects came from.

[Engineering walkthrough](docs/walkthrough.md) · [Test evidence](docs/verification.md) · [Logging](docs/logging.md) · [Security](SECURITY.md)

## Stack

- Web: Next.js, TypeScript, Tailwind CSS
- API: NestJS, TypeScript
- Database: PostgreSQL, Prisma
- Auth/Integrations: Clerk JWT auth plus env-gated Google Maps, Twilio, OpenAI, property provider, and S3 integration boundaries.

## Run a local demo

Use Node.js 24, npm 11 and Docker Compose with a fresh, disposable database. The seed and test workflows write data. Keep development authentication on a trusted local machine. No paid provider credentials are needed for this walkthrough.

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d --wait postgres
$env:DATABASE_URL = "postgresql://postgres:postgres@localhost:55432/totalrei?schema=public"
$env:ALLOW_DEV_AUTH = "true"
$env:WEB_ORIGIN = "http://localhost:3000"
$env:MAPS_PROVIDER = "fake"
$env:VOICE_PROVIDER = "fake"
$env:AI_PROVIDER = "fake"
$env:STORAGE_PROVIDER = "mock"
$env:QUEUE_PROVIDER = "memory"
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

Open [the dashboard](http://localhost:3000/dashboard). The API runs on port 4000 under `/api/v1`. Stop the development servers with Ctrl+C and run `docker compose stop postgres`. Keep any pre-existing database volume separate from this demo.

## Implemented MVP Surface

- Manual lead intake with property, owner, contacts, initial score, activity, analytics event, and audit log.
- Clerk-compatible JWT guard, role and permission guard, tenant-scoped owners/properties/leads, and assigned-lead restrictions for acquisition reps.
- Lead list/detail/update/status workflows with organization isolation through authenticated local users.
- Nested lead resources for activities, scoring, MAO calculations, comparable properties, calls, and contract drafts.
- Follow-up task listing, creation, and completion workflows.
- CSV import with upload persistence, row validation, duplicate detection, import summary, activity, audit, and analytics events.
- Google Maps provider abstraction with address autocomplete, geocoding/normalization, normalized address storage, lat/lng storage, and comp distance calculation.
- Twilio voice provider abstraction with click-to-call, signed webhook validation, call status sync, recording URL persistence, activity events, and analytics events.
- Quo native AI intake webhooks with signed delivery validation, Sona summary lead creation, configured round-robin assignment, SMS/email alerts, and review-state intake tracking.
- Full-platform additive schema for property intelligence, discovery caching, seller profiles, unified activity, deals, offers, media, buyers, disposition campaigns, investor packets, and packet events.
- PropStream-style `/leads/discovery` workspace backed by `POST /api/v1/leads/discovery/search`, saved searches, bulk audit actions, and property-to-lead conversion.
- Property workstation APIs for research, value, debt, comps, media, and activity under `/api/v1/properties`.
- Deal, offer, media upload-session/analysis, buyer, and disposition packet APIs under `/api/v1/deals`, `/api/v1/media`, `/api/v1/buyers`, and `/api/v1/disposition`.
- Structured request logging with request ID, org/user metadata, status, and latency without logging sensitive bodies.
- OpenAI provider abstraction for call summaries and extracted seller signals, with human approval required before any lead status change.
- Analytics endpoints for dashboard overview, pipeline, sources, reps, geography, and deal metrics.
- CRM web shell with API-backed dashboard, discovery workspace, lead pipeline, property workstation, properties, deals/offers, buyers, manual lead creation, CSV import, pipeline board, analytics, contracts, and settings pages.

## Verification

Use the [verification instructions](docs/verification.md) to run the database and browser suites. This portfolio snapshot is for local evaluation. Deployment automation, internal planning files and live webhook setup have been omitted.

## License

Recruiters and engineering teams can explore the source code, run the demo locally with synthetic data, and use the [test suite](docs/verification.md) to evaluate the application.

See the [license for this version](LICENSE) for terms covering use, modification, redistribution, and commercial use. Third-party dependencies retain their own licenses.
