# Security and responsible reporting

Report suspected issues privately to the repository owner through GitHub private vulnerability reporting if enabled, or a private maintainer channel. Include the affected revision, expected behavior and a minimal synthetic reproduction. Never attach credentials, customer data or live session logs to a public issue.

## Deployment boundaries

- Keep developer authentication disabled outside local development. Production ignores the development identity header. Configure the Clerk issuer, audience and allowed origins for the target deployment.
- Use separate database credentials for development, testing and deployment. Never seed a customer database. Keep local database ports on loopback.
- Protect access to operational logs and webhook payloads. The request logger omits bodies but includes user and organization identifiers. Define retention and deletion policies before onboarding customers.
- Replace example secrets and review provider callback URLs. Use a secret manager and rotate any credential disclosed through source control.
- Review lockfile changes with npm audit and rerun integration tests. Transitive overrides require revalidation when upgrading the CLI, build tools or Prisma.

See [verification scope](docs/verification.md).
