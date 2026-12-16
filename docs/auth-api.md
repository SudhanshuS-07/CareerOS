# Authentication and API foundation

Day 4–5 recovery: database-backed opaque sessions, credential registration/login/logout, profile API, and owner-scoped application CRUD with status history. Local registration is enabled in development; production registration is disabled by default.

## API contract
All mutating JSON requests require an exact configured Origin and application/json (logout/delete need only Origin). The browser supplies the session cookie. Errors have an error message and an appropriate HTTP status. Responses are not cached.
- POST /api/auth/register: name, email, password (15–128 characters)
- POST /api/auth/login: email, password
- POST /api/auth/logout; GET /api/auth/session
- GET /api/profile; PATCH /api/profile: name
- GET /api/applications?cursor=...: at most 50 owner-scoped records
- POST /api/applications: company, title, optional url/status/deadline/followUpAt/notes
- GET/PATCH/DELETE /api/applications/:id: owner-scoped; other accounts receive 404
- Status changes include transactional audit events. Competing changes can return 409.

## Decisions and limits
Uses Node's native scrypt (N=32768, r=8, p=3), random salts, constant-time comparisons, random 256-bit session tokens with SHA-256 digests stored in PostgreSQL, a seven-day absolute expiry, and HttpOnly/SameSite cookies (Secure, host-only in production). Uses explicit Origin checks and bounded JSON reading. Database fixed-window counters limit credential attempts per email and globally; shared global capacity can be exhausted by abuse. Add gateway/IP-based limits, expired-session and counter cleanup, email verification, password reset and operational monitoring before a public release. Do not set ALLOW_REGISTRATION=true on a public installation without addressing this. No credentials or live services are included.

The implementation uses native cryptography rather than adding the previously proposed Auth.js dependency; this is a local-first credential-session foundation, not a security audit or production-ready identity service.

## Test plan
Run npm install, npm run db:validate, npm run db:migrate -- --name auth_sessions, npm run typecheck, npm run lint, npm run build, npm run dev. Run the credential tests with npm test. Verify register/login/logout, expired sessions, identity isolation using two separate browser profiles, invalid JSON/origin, application status history and concurrent update handling against a real local PostgreSQL database. Application management UI and live analytics are later milestones. Runtime integration and deployment have not been verified.

A separate `npm run test:integration` suite exercises registration, sign-in, sign-out, validation, origin protection, cross-account denial and status history against a disposable local database. It creates test accounts; never run it against production. Integration suite has not been executed here.
