# CareerOS architecture

## Scope and acceptance criteria
A signed-in user can create, edit, search and move their own applications through a pipeline, record interview preparation and resume metadata, and view derived analytics. Data survives sessions. Cross-account access is denied. Matching explains its score rather than inventing job suitability. External AI and file hosting are optional, not required for the core workflow.

## System design
- Next.js App Router: responsive pages and server-side route handlers.
- Domain services: application transitions, validation, analytics and matching; keep business logic separate from presentation.
- PostgreSQL through Prisma: relational persistence and migrations.
- Authentication: established session-based library, server-side authorization on every private operation.

## Data model (proposed)
User owns Application, ResumeRecord, PortfolioItem and InterviewSession. Application has company, title, URL, status, deadline, notes and timestamps; StatusEvent records transitions. InterviewSession optionally references Application. ResumeRecord stores metadata and optional authorized file reference, not public personal documents. All private queries are scoped by owner ID. Index owner/status and owner/deadline.

## Security and reliability
Validate inputs server-side; enforce ownership, safe redirects and session protection; keep secrets out of Git; use environment variables and least-privilege database credentials. Do not log resume content or personal notes. Use transactional status changes and derive analytics from persisted records. No paid services without approval.

## Verification plan
Unit tests for validation, matching and analytics; integration tests for persistence and authorization; browser tests for keyboard navigation and application lifecycle when runtime access is available. Record actual results and limitations.

## Milestones
| Day | Deliverable |
| --- | --- |
| 1 | Architecture and scope |
| 2 | Scaffold and schema |
| 3 | Dashboard and navigation |
| 4 | Authentication and profiles |
| 5 | API and persistence |
| 6 | Application CRUD |
| 7 | Kanban workflow |
| 8 | Resume and portfolio records |
| 9 | Interview preparation |
| 10 | Analytics |
| 11 | Search, filters and follow-up reminders |
| 12 | Explainable skill matching |
| 13 | Security and performance |
| 14 | Integration testing and fixes |
| 15 | Final polish, documentation and deployment preparation |

Target: December 26, 2026. Hosting, runtime access and credentials are dependencies; do not represent untested functionality as verified.
