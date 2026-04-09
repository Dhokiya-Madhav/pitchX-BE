# Password reset (players and owners)

Both roles share the `users` table. Reset uses a single flow on `/users`.

## Environment

| Variable | Purpose |
|----------|---------|
| `FRONTEND_URL` | Base URL for email links (no trailing slash), e.g. `https://app.example.com` or `http://localhost:5173`. |
| `PASSWORD_RESET_EXPIRES_MINUTES` | Optional. Default `60`. Token validity window. |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` | Required to send email (see `src/utils/mailer.js`). |

## Database

Run once:

```bash
psql $DATABASE_URL -f db/password_reset_tokens.sql
```

If `users.id` is UUID (not `BIGINT`), use the UUID variant documented in that file.

## API

### Request reset

```http
POST /users/forgot-password
Content-Type: application/json

{ "email": "player@example.com" }
```

**Response (always 200 when email format is valid):**

```json
{
  "success": true,
  "message": "If an account exists for this email, you will receive reset instructions."
}
```

Invalid email format → **400** `{ "success": false, "message": "Invalid email address" }`.

There is no response that reveals whether the email exists.

### Validate token (optional UI check)

```http
POST /users/reset-password/validate
Content-Type: application/json

{ "token": "<token-from-email>" }
```

**200:**

```json
{ "success": true, "data": { "valid": true } }
```

**400:** `{ "success": false, "message": "Invalid or expired reset link." }`

### Complete reset

```http
POST /users/reset-password
Content-Type: application/json

{ "token": "<token-from-email>", "password": "newSecurePass1" }
```

**200:**

```json
{ "success": true, "message": "Password updated. You can sign in." }
```

**400:** invalid/expired token, or password shorter than 8 characters.

## Frontend routes

- `/auth/forgot-password` — submit email.
- `/auth/reset-password?token=...` — link from email (`FRONTEND_URL` must match the app origin users open).

## Manual checks

1. Run SQL migration; set `FRONTEND_URL` and mail env vars.
2. `POST /users/forgot-password` with a known player or owner email → receive mail with link.
3. Open link → set new password → login with `/users/login` or `/owners/login` as appropriate.
