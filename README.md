# StudySync

> A focused academic workspace for organizing courses, building study notes, capturing spoken ideas, and collaborating with classmates.

![StudySync dashboard](docs/screenshots/dashboard-overview.png)

[![Next.js](https://img.shields.io/badge/Next.js-16-17202A?logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![SQLite](https://img.shields.io/badge/SQLite-persistent-4F806B?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![CI](https://github.com/Aurpo-001/Studysync/actions/workflows/ci.yml/badge.svg)](https://github.com/Aurpo-001/Studysync/actions/workflows/ci.yml)

## Why StudySync

Lecture notes, recordings, slide decks, and group conversations often end up scattered across different tools. StudySync puts those workflows into one restrained, responsive interface. It is designed around an actual CSE470 SRS and now ships with a complete local demo—no third-party account or API key is required.

## Product tour

| Notes library | Collaboration |
| --- | --- |
| ![Searchable note cards with tags and course filters](docs/screenshots/notes-library.png) | ![Study group chat and notification centre](docs/screenshots/collaboration.png) |

| Voice studio | Mobile workspace |
| --- | --- |
| ![Browser speech-to-text workspace](docs/screenshots/voice-studio.png) | ![Responsive mobile dashboard](docs/screenshots/mobile-dashboard.png) |

## Working features

- Secure registration and sign-in with hashed passwords, HTTP-only sessions, expiry, and protected data access
- SQLite persistence with foreign keys, WAL mode, indexes, and seeded demo content
- Course creation, course-specific workspaces, colour coding, and safe course removal
- Notes with editing, tags, course assignment, favourites, timestamps, search, filters, soft deletion, recovery, and permanent deletion
- PDF, image, text, and PowerPoint attachments stored with access-controlled download routes
- Browser speech recognition that saves a reviewed transcript as a normal study note
- Note sharing with view/edit permissions and collaborator notifications
- Persistent one-to-one study-group messaging and an activity centre
- Light/dark themes, keyboard focus states, mobile navigation, and responsive layouts

See [the requirements coverage document](docs/REQUIREMENTS.md) for the implementation status of the SRS use cases.

## Quick start

Requirements: Node.js 22+ and npm 10+.

```bash
git clone https://github.com/Aurpo-001/Studysync.git
cd Studysync
npm ci
npm run dev
```

Open `http://localhost:3000` and use the seeded account:

```text
Email:    demo@studysync.app
Password: demo1234
```

The database is created automatically at `.data/studysync.db`. To keep it elsewhere, copy `.env.example` to `.env.local` and change `STUDYSYNC_DATA_DIR`.

## Quality checks

```bash
npm run typecheck
npm run lint
npm run build
npm audit --audit-level=moderate
```

The GitHub Actions workflow runs the same checks for every push and pull request.

## Architecture

```text
Next.js App Router UI
        │
        ├── session authentication (HTTP-only cookie)
        ├── /api/workspace (validated application actions)
        └── /api/attachments (validated file storage/streaming)
                         │
                         ▼
                  SQLite database
          users · sessions · courses · notes
       attachments · shares · messages · notifications
```

More detail is available in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Repository structure

```text
src/
├── app/                  routes, API handlers, global design system
├── components/           landing, authentication, and workspace UI
└── lib/                  auth, database schema, and shared types
docs/
├── screenshots/          verified product screens
├── ARCHITECTURE.md       design and security decisions
└── REQUIREMENTS.md       SRS traceability matrix
```

## Security notes

- Passwords are derived with Node.js `scrypt` and a unique salt.
- Session identifiers are random, server-stored, HTTP-only, same-site cookies.
- Every database mutation is scoped to the authenticated user.
- Attachment type and size are validated; downloads require note ownership or an explicit share.
- Secrets, database files, and local uploads are excluded from version control.

For a production deployment, place `STUDYSYNC_DATA_DIR` on a persistent volume, use HTTPS, rotate sessions centrally, and add rate limiting at the reverse proxy or platform edge.

## Licence

Released under the [MIT License](LICENSE).
