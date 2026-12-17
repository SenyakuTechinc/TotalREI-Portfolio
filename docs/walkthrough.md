# How a seller becomes a qualified lead

A representative finds a promising property. Another representative may already be talking to the owner. The first engineering question is whether the team already has the record. The second is whether this user may see it.

## Follow the request

| Layer | What to inspect | Why it matters |
| --- | --- | --- |
| [Search page](../apps/web/app/leads/discovery/page.tsx) | Address input and property cards | The search preserves the user's query when navigating. |
| [API client](../apps/web/lib/api.ts) | getDiscovery and request headers | A Headers instance carries authentication. Spreading it into a plain object can silently drop those headers. |
| [Authentication](../apps/api/src/common/guards/jwt-auth.guard.ts) | User lookup and JWT verification | The server resolves identity before business logic runs. |
| [Discovery](../apps/api/src/discovery) | Organization filters and property selection | Search results and conversion must respect the current tenant. |
| [Schema](../packages/database/prisma/schema.prisma) | Property, lead, owner and activity relations | A record can carry a history across workflow stages. |

## Two decisions worth reviewing

**Duplicate handling.** A matching address can indicate repeat intake. The duplicate check stays within the organization so that one company's records cannot inform another company's search. See the manual and CSV cases in the [integration suite](../apps/api/test/api.integration.spec.ts).

**External events.** Phone providers can retry a webhook. The tests submit signed fixtures and check repeat handling. This lets the team verify routing without placing a call or sending a real message.

## What the demo shows

![Lead records and assignment](screenshots/leads.png)

The lead table connects qualification, estimated value, assignment and next steps.

![Pipeline stages](screenshots/pipeline.png)

The board groups leads by stage so a manager can see where work has accumulated.

![Acquisition analytics](screenshots/analytics.png)

The analytics view compares sources and acquisition activity. Map previews and provider fixtures are illustrative. Some discovery buttons are visual prototypes. The local demo does not establish live provider connectivity, financial outcomes or production scale.
