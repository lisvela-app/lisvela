# Security

Please report vulnerabilities privately using GitHub Security → Report a vulnerability. Do not include tokens, personal data or private list contents in public issues.

- OAuth secrets must never be included in `VITE_` variables or committed to Git.
- Graph access tokens are not stored in task tables.
- Row-level security restricts list access to members. Membership is added through a validated, expiring, single-use invitation.
- Invitation tokens are stored as SHA-256 hashes.
- Version checks protect task and step updates against concurrent changes.
- The Windows bridge uses context isolation and a sandbox. The main process validates the sender and destination.
