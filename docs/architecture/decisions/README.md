# Architecture decision records

Record a significant architectural decision as `NNNN-short-title.md`, numbered in sequence. Each record has Status, Context, Decision, Consequences and Source. Never rewrite an accepted record. To change a decision, add a new record that supersedes it and set the old record's status to `Superseded by NNNN`.

Records 0001 to 0005 were written after the MVP from its plan and documents. They contain only rationale that was recorded at the time.

| ADR | Decision | Status |
| --- | --- | --- |
| [0001](0001-single-container-static-export.md) | One container: FastAPI serves the API and the static Next.js export | Accepted |
| [0002](0002-board-json-document-with-revision.md) | One board JSON document per user with revision-checked writes | Accepted |
| [0003](0003-ai-structured-outputs-server-validated-batches.md) | AI card changes through Structured Outputs, validated and committed atomically on the server | Accepted |
| [0004](0004-chat-history-in-page-memory.md) | Chat history kept only in page memory | Accepted |
| [0005](0005-signed-cookie-session-startup-key.md) | Signed cookie session with a key generated at startup | Accepted |
