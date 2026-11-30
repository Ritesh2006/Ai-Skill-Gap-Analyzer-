# Security & Safety Protocols

## Security Measures
- **Auth**: JWT with access token (15m expiry) and refresh token rotation. Password hashing using bcrypt.
- **Role-Based Access Control (RBAC)**: Strict permission checks on router endpoints (`STUDENT`, `PROFESSIONAL`, `ADMIN`).
- **Prompt Injection Defense**: Sanitized input wrapper; retrieved documents wrapped in untrusted data boundaries.
- **Rate Limiting**: Sliding window rate limits enforced per IP and per authenticated user via Redis.
