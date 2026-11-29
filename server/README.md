# Portfolio API configuration

The Express API runs from this directory.

## Required environment

- `MONGO_URI`: MongoDB connection string. The server refuses to start if it is missing or the database connection fails.
- `PORT`: optional HTTP port; defaults to `5000`.
- `FRONTEND_ORIGINS`: optional comma-separated list of exact browser origins allowed by CORS. Defaults to `https://developer-portfolio-client.vercel.app`. Add the exact production and preview origins used by your frontend host; do not use a wildcard.
- `ADMIN_PASS`: unique, high-entropy admin password. There is no built-in/default password.
- `ADMIN_SESSION_SECRET`: a separate random secret of at least 32 characters used to sign short-lived admin sessions.

Generate a session secret with:

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

If either admin secret is missing, admin login, message listing and deletion fail closed with HTTP 503. The login endpoint is `POST /api/contact/admin/login` with JSON `{"password":"..."}`. It returns a bearer token that expires after 15 minutes. Send it as `Authorization: Bearer <token>` when listing or deleting messages.

Login attempts and public contact submissions are limited to five requests per client IP per 15 minutes. These in-memory limits protect a single running instance; if you scale the API to multiple instances, move rate-limit state to a shared store such as Redis.

The health endpoint returns HTTP 200 only when MongoDB is connected, and HTTP 503 otherwise. Contact message listing and deletion always require a valid signed admin token. Public contact input is validated and bounded, and API errors do not expose database details.

Run backend security regression tests with:

```sh
npm test
```

Never commit production secrets to this repository. Rotate both admin secrets if they have ever been exposed.


## Admin password recovery

The admin login supports email-based password recovery. Configure the variables in `.env.example` in the server deployment environment (Render, for example); never commit real credentials.

- Set `ADMIN_RECOVERY_EMAIL` to the exact mailbox you control.
- Configure SMTP credentials and `MAIL_FROM` with your email provider.
- Set `FRONTEND_URL` to the deployed frontend's HTTPS origin.
- Keep `ADMIN_SESSION_SECRET` private and at least 32 characters long.
- Keep `ADMIN_PASS` configured as the bootstrap password. After a successful reset, the new scrypt-hashed password is stored in MongoDB and takes precedence over `ADMIN_PASS`.

Reset links expire after 15 minutes, are single-use, and are stored only as SHA-256 token hashes. Passwords require at least 12 characters with uppercase, lowercase, a number and a symbol. A successful reset increments the credential version, invalidating existing admin sessions. The API returns a generic response for recovery requests to avoid revealing whether an email address is configured.

Install dependencies with `npm install` in `server`, then deploy the updated server and frontend. The feature will not send email until valid SMTP settings and the recovery mailbox are configured.
