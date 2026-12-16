# CareerOS

A full-stack career management workspace for students and early-career professionals.

**Status:** Day 4–5 recovery — authentication, profile and application API source implemented; runtime verification pending.

## Planned capabilities
- Private accounts and application tracking with a Kanban pipeline
- Resume and portfolio records, interview preparation and follow-up dates
- Career analytics and transparent skill matching
- Search, filters and accessible responsive dashboard

## Proposed stack
Next.js, TypeScript, Tailwind CSS, PostgreSQL and Prisma. Authentication uses opaque database sessions and native scrypt password hashing. AI integration is optional; deterministic matching is the baseline.

## Development
The 15-day development cycle runs December 12–26, 2026. See [architecture and milestones](docs/architecture.md). See [local setup](docs/setup.md) for scaffold commands. Installation and build verification are pending.

## Interface preview
The home page includes responsive navigation, a career snapshot, application pipeline, interview preparation and document sections. Navigation uses real section anchors. Metrics not connected to the analytics UI display a dash rather than fabricated data. The interface includes a skip link, visible keyboard focus and reduced-motion-aware styling. Browser rendering, accessibility audits and runtime tests remain pending.

No live deployment or runtime tests have been completed.

## Account and API foundation
See [authentication and API implementation](docs/auth-api.md) for endpoints, security choices and verification instructions. Do not deploy public registration before completing account verification and operational hardening.
