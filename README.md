# Totalizer — local-first starter

This version uses free/open-source software and a local PostgreSQL database. No Supabase or cloud photo storage is required for local development.

## Included

- Next.js dashboard demo
- Prisma ORM and PostgreSQL data model
- Prisma client singleton
- Local meter-photo storage helper (stores outside `public/`)
- Database health endpoint: `/api/health/db`
- `.env.example` for local PostgreSQL

## 1. Install PostgreSQL on Windows

Recommended: use the official Windows installer linked from:
https://www.postgresql.org/download/windows/

In the installer:
- Select PostgreSQL Server, pgAdmin 4 and Command Line Tools.
- Keep port `5432`.
- Set a strong password for the `postgres` database superuser and save it safely.
- Finish the installation.

The official PostgreSQL Windows download page explains the installer components:
https://www.postgresql.org/download/windows/

## 2. Create the Totalizer database

Open PowerShell. If `psql` is not on PATH, use the full path below (adjust `17` if you installed another major version):

```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -h localhost -p 5432
```

Enter the password you created in the installer. At the `postgres=#` prompt, run:

```sql
CREATE DATABASE totalizer;
\q
```

Alternative one-line command:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\createdb.exe" -U postgres -h localhost -p 5432 totalizer
```

If Windows cannot find the path, open `C:\Program Files\PostgreSQL\` and replace `17` with the installed version folder.

## 3. Configure the project

From the folder containing `package.json`:

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

Replace `YOUR_POSTGRES_PASSWORD` with the password you chose. If the password contains URL-special characters such as `@`, `:`, `/`, `#` or `%`, URL-encode those characters or choose a strong password that avoids them.

Example:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/totalizer?schema=public"
```

Install dependencies and create Prisma's generated client:

```powershell
npm.cmd install
npm.cmd run db:generate
```

Create the database tables:

```powershell
npm.cmd run db:migrate -- --name init
```

Open Prisma Studio to inspect tables:

```powershell
npm.cmd run db:studio
```

Start the website:

```powershell
npm.cmd run dev
```

Open:
- Website: http://localhost:3000
- Database health check: http://localhost:3000/api/health/db
- Prisma Studio: URL printed in the terminal (usually http://localhost:5555)

A successful health check returns:

```json
{"ok":true,"database":"connected"}
```

## 4. Local meter-photo storage

The helper `lib/local-photo-storage.ts` saves JPG, PNG and WEBP photos under:

```text
data/uploads/<industry-id>/<generated-file-name>
```

This folder is excluded from Git and is outside `public/`, so files are not directly web-accessible. The helper enforces an 8 MB limit and generated filenames.

It is intentionally not exposed through a public upload endpoint yet. Before wiring it to the operator form, implement authentication, authorization, tenant ownership checks, CSRF/origin protections, image content validation and an authenticated download endpoint. Never accept a client-provided industry ID as authorization.

## Production deployment checklist

The application now includes Super Admin authentication, live dashboard metrics, industry registration, plant and meter configuration, industry-scoped user provisioning, GPS/photo reading submission, and verification audit logging.

Before production:

1. Provision PostgreSQL with a least-privilege application user and automated backups.
2. Set production `DATABASE_URL` and a random `AUTH_SECRET` of at least 32 characters. Keep them server-only.
3. Run `npm.cmd run db:deploy` against the production database. Do not use `db:push` for production.
4. Keep `data/uploads/` on durable persistent storage and back it up with PostgreSQL.
5. Complete one authenticated end-to-end test: industry → plant → meter → user → photo/GPS reading → verification.
6. Serve the app behind HTTPS and a trusted reverse proxy.
7. Remove `ADMIN_SETUP_KEY` after the first Super Admin is created.
8. Configure monitoring, error logging, backup restore tests, and a deployment rollback plan.

The built-in rate limiter is process-local. For a multi-instance deployment, replace it with a shared Redis or gateway rate limiter.

## Security and backup reminders

- Never commit `.env.local` or upload photos to Git.
- Do not expose the PostgreSQL `postgres` superuser credentials to browser code.
- Create a least-privilege database user for the app before production.
- Add server-side authorization and test tenant isolation before entering real client data.
- Back up PostgreSQL and `data/uploads/` together.


## First Super Admin setup

1. Keep `DATABASE_URL` in `.env.local` and add `ADMIN_SETUP_KEY` (at least 24 characters) and `AUTH_SECRET` (at least 32 characters). Use different random values.
2. Generate a random value twice in PowerShell:
   ```powershell
   $bytes = New-Object byte[] 32
   [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
   [Convert]::ToBase64String($bytes)
   ```
3. Restart Next.js and open `/setup` on the port shown in the terminal.
4. Enter your name, email, password (minimum 12 characters), and setup key.
5. Remove `ADMIN_SETUP_KEY` from `.env.local` after successful setup and restart Next.js.
6. Sign in at `/login`.

Passwords are bcrypt-hashed and sessions use HTTP-only signed cookies. Login, setup, and reading submissions are rate-limited. Uploaded images are checked against their file signatures, and security response headers are enabled. Email verification, account recovery, shared distributed rate limiting, and an authenticated photo-download endpoint remain future enhancements.
