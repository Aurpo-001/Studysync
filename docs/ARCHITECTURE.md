# Architecture

StudySync is a self-contained Next.js application. The browser renders the workspace; route handlers enforce authentication, validate inputs, and own every database operation. This keeps credentials and raw attachment data out of client-side storage.

## Request flow

1. Registration or sign-in creates a random session record and an HTTP-only cookie.
2. The dashboard requests a user-scoped workspace snapshot from `/api/workspace`.
3. Mutations are validated with Zod, executed with parameterized SQLite statements, and return a fresh snapshot.
4. Attachments are stored as BLOBs and streamed only after an ownership/share check.

## Data model

- `users` — account name, unique email, salted password hash
- `sessions` — random token, user reference, expiry
- `courses` — owner, course identity, visual metadata
- `notes` — content, tags, source, favourite/trash state, timestamps
- `attachments` — note-scoped binary resources and MIME metadata
- `shares` — note, recipient email, view/edit permission
- `messages` — sender, recipient, body, timestamp
- `notifications` — recipient activity with read state

Foreign keys are enabled, the database uses WAL journalling, and common user/date lookups are indexed.

## Deployment

The default SQLite adapter is ideal for local demos, coursework evaluation, a VPS, or a container with a mounted volume. Serverless deployments with ephemeral filesystems should replace `src/lib/db.ts` with a managed SQL adapter while keeping the API and UI contracts unchanged.
