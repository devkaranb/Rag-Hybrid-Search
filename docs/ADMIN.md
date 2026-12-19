# Admin sign-in setup

The admin area uses a single configured username, a scrypt password hash, and server-side sessions stored in PostgreSQL. The raw password is not stored. Keep the password hash and session secret in `.env`; never commit or share them.

## 1. Generate a password hash

Run this in PowerShell from the project folder. The password is entered as a secure prompt and is not displayed:

```powershell
$securePassword = Read-Host "Create admin password (12+ characters)" -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
  $env:ADMIN_PASSWORD_TO_HASH = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
  npm.cmd run hash-admin-password
} finally {
  Remove-Item Env:ADMIN_PASSWORD_TO_HASH -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  Remove-Variable securePassword -ErrorAction SilentlyContinue
}
```

Copy the printed `ADMIN_PASSWORD_HASH=...` line into `.env`. The hash is safe to store there; the entered password is not.

## 2. Generate a session secret

Run:

```powershell
npm.cmd run generate-session-secret
```

Copy the printed `SESSION_SECRET=...` line into `.env`. Set the username as well. Your `.env` should include:

```dotenv
ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH='paste-the-generated-scrypt-hash-here'
SESSION_SECRET=paste-the-generated-random-secret-here
```

Keep these values local and private. Restart the app after saving `.env`.

## 3. Create the PostgreSQL session table

With PostgreSQL running, apply the migration:

```powershell
npm.cmd run migrate -- up --config-file migrations.config.mjs
```

This creates the `app_sessions` table used to persist sign-in sessions.

## 4. Manually verify sign-in

Open [http://localhost:3000/admin](http://localhost:3000/admin). It should redirect to the sign-in page.

1. Submit an incorrect password once; confirm sign-in is rejected with a generic message.
2. Sign in with the configured username and password; confirm the admin dashboard appears.
3. Refresh the dashboard; confirm the session remains active.
4. Sign out; revisit `/admin`; confirm it redirects back to sign-in.

Sign-in allows five attempts per IP in a 15-minute window. The session expires after eight hours of inactivity. Cookies are HTTP-only and SameSite Lax; production cookies are marked Secure.

## Document management

After signing in, the dashboard lets you upload one PDF or UTF-8 `.txt` file at a time (maximum 10 MB). Text is extracted, chunked, embedded with the configured Ollama model, and indexed in PostgreSQL. Uploaded originals are stored under the ignored `uploads/` directory. The dashboard lists document status and chunk count. Deleting a document also removes its searchable chunks; uploaded originals are removed from local storage.

### Manual verification

1. Create a temporary `.txt` file with a unique sentence, then upload it from `/admin`.
2. Confirm the dashboard shows it as `completed` and displays a nonzero chunk count.
3. Ask the chat a question that depends on the unique sentence; confirm the uploaded file appears as a source.
4. Upload a PDF and confirm it also completes. Try an unsupported file extension and confirm it is rejected.
5. Delete the temporary text document. Confirm it disappears from the dashboard and its unique sentence no longer appears in search results.

### Manual error and retry check

1. Create a second temporary `.txt` file with a unique sentence that is not already in the knowledge base.
2. Temporarily exit Ollama from its Windows tray menu, then upload that file. The admin page should show a clear service availability message, and the document should show `failed` without displaying a stack trace or provider details.
3. Start Ollama again and upload the exact same file. Confirm the failed document is retried and reaches `completed`.
4. Delete the temporary document after the check.

Unsupported file types and files over 10 MB are rejected with a short explanation. Internal provider and database errors are logged by the server and are not included in the admin page response.
