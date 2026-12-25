# Security and data boundaries

Treat staging as public. Only use synthetic inputs. Never submit credentials as logs. Report security issues privately to the repository owner with redacted reproduction details.

| Capability | Owner | Admin | Responder | Viewer |
|---|---|---|---|---|
| Read workspace records and export | Yes | Yes | Yes | Yes |
| Edit incidents, investigate, decide, update services and procedures | Yes | Yes | Yes | No |
| Change workspace settings, rotate webhook and view deliveries | Yes | Yes | No | No |
| Invite responder or viewer | Yes | Yes | No | No |
| Invite admin, change roles or remove non-owners | Yes | No | No | No |

All accounts can create another space or redeem a single-use invitation. Only an owner may change other memberships. Invitations are bearer capabilities valid for 24 hours. Disclose them privately. Removing someone blocks subsequent workspace requests. It cannot retract data already received.

- Passwords use Node scrypt with independent random salts. Passwords are 12–128 characters. Login uses a generic failure, including for missing accounts. Registration success can still reveal address availability. There is no email verification, configured email reset provider, OAuth or MFA.
- The server stores only digests of 256-bit session secrets. Production cookies use the __Host- prefix, Secure, HttpOnly, SameSite=Lax, path / and a one-day expiry. Login issues a new secret. Logout deletes the session. Profile can revoke other sessions. Browser storage holds preferences and the selected workspace ID only.
- Each protected request resolves identity and then checks membership for the requested space. SQL uses bound values. Authorization lives in application code. There is no database row-level security. Add RLS before increasing trust or sharing database access.
- Browser writes require application/json and X-Ops with value 1. The API checks Origin when supplied, enables no cross-origin reads and uses Helmet. Webhooks instead require a separate bearer secret and idempotency key. JSON bodies are limited to 48 KB. IP limits are local to the process. Validate proxy trust and add a distributed limiter, global quotas and signup abuse controls before scaling.
- The demo uses a separate HttpOnly cookie, 30-minute in-memory sessions, 64 retained sessions and 80 objects per type. Sessions can disappear on restart or eviction. Demo routes cannot call external AI or the integration credential path.
- External AI requires provider configuration, workspace opt-in and a server allowlist in production. Logs, other incidents' raw text and resolution bodies are omitted from model requests. Pattern filtering of current descriptions and service names is imperfect. No untrusted text is executed. Structured references must point to retrieved records. Prose and relevance may be wrong. There is no certainty guarantee.
- Disabling retrieval or excluding an incident affects future runs only. Past evidence snapshots and decisions remain. No timed deletion policy covers stored incident text. Before real data, implement retention and erasure across snapshots, encrypted backups, secret scanning, export controls, monitoring, audit integrity and independent review.

Store secrets in the hosting provider's private environment settings. Never commit them, put them under VITE_ or include them in screenshots. Rotate provider and webhook credentials immediately if exposed.
