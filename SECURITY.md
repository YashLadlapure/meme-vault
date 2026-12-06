# Security

## Reporting a vulnerability

Please do not open a public issue for security problems. Use GitHub's private
reporting (Security tab, "Report a vulnerability") or email the address on my
GitHub profile. I'll acknowledge within a few days and keep you updated until it's fixed.

## What is in place

- Sessions are httpOnly, Secure, SameSite=Strict cookies scoped to `/api`. No token is readable from JavaScript.
- State-changing requests must carry an `X-Requested-With` header as a second CSRF layer.
- Passwords are hashed with bcrypt (cost 12). Login takes the same time for known and unknown emails.
- Every route validates input with Zod. Mongoose runs with `sanitizeFilter`, so operator objects in query values are neutralised.
- Every read and write is scoped to the signed-in user, and folder ownership is checked before any upload.
- Uploads are checked by file signature, not just Content-Type, limited to 4 MB, and only JPG, PNG, GIF and WebP are accepted.
- Rate limits on the API overall, on sign-in and sign-up, and on uploads.
- The server refuses to start without a real `JWT_SECRET`.
- Strict Content-Security-Policy, HSTS, `nosniff`, `frame-ancestors 'none'` and a restrictive Permissions-Policy on the client; `helmet` on the API.
- Dependencies are audited in CI and tracked by Dependabot.

## Operating notes

- Generate the signing key with `openssl rand -base64 48`, and rotate it if it is ever exposed. Rotating signs everyone out.
- The rate limiter keeps counters in memory, so on serverless the limits apply per instance.
- Turn on GitHub secret scanning with push protection for this repository.
