# SRS traceability

This document maps the supplied CSE470 StudySync requirements to the current implementation.

| Requirement | Status | Implementation |
| --- | --- | --- |
| Account registration and authentication | Complete | Salted password hashes, server-side sessions, protected routes |
| Create, edit, categorize, and delete notes | Complete | Course assignment, tags, timestamps, favourites, trash and recovery |
| Upload images, PDF, text, or slides | Complete | Validated 5 MB attachments with authenticated inline preview/download |
| Speech-to-text | Complete | Browser speech recognition with editable transcript and note creation |
| Share notes and control access | Complete | Recipient email plus `view` or `edit` permission |
| Collaboration notifications | Complete | Persistent recipient notifications with unread/read state |
| In-app messaging and history | Complete | Persistent one-to-one message threads |
| Course folders and navigation | Complete | Course workspaces, counts, colours and filters |
| Search and filtering | Complete | Full-text client search across title, content and tags plus course/favourite filters |
| Responsive and accessible interface | Complete | Mobile navigation, responsive grids, labelled controls and focus-visible states |
| Persistent relational storage | Complete | SQLite schema with foreign keys, indexes and transactions-safe WAL mode |

## Explicit boundaries

- Speech recognition availability depends on browser support; manual transcript editing remains available everywhere.
- The local adapter deliberately limits attachments to 5 MB. Production deployments may move binary content to object storage.
- Email delivery is not included; notifications are in-app as required by the SRS.
