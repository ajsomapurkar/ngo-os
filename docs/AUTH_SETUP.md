# Sign-in, roles and branding

Staff sign in with **email + password**. No emails are sent: the first NGO admin is created with a
script, and after that admins add staff from the **Team** page with a role and a temporary password.

## Roles

| Role | Sees | Can manage team |
|---|---|---|
| Field worker | Own cases | No |
| Supervisor | All cases in the NGO, Impact, Network | No |
| Program manager | Everything a supervisor sees, plus Reports | No |
| NGO admin | Everything, plus the Team page | Yes |

Rules the API enforces: only admins manage the team; an admin cannot pause or demote themselves;
every NGO keeps at least one active admin; a password can only be reset by an admin of the person's
only NGO. Pausing access blocks the person immediately on their next request.

## 1. Add the secret key to the API (once)

Supabase → Project Settings → **API Keys** → copy the **secret** key (`sb_secret_...`, or the legacy
`service_role` key). Add it to `apps/api/.env`:

```
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
```

This key can manage every account. It stays in `apps/api/.env` only: never in the web app, a chat or Git.

## 2. Create the first admin (once per NGO)

```cmd
cd apps\api
node scripts\create-admin.js you@example.org "Your Name" "ChooseAPassword123"
```

It creates the account (or sets the password if the email already has one) and makes you admin of the
Demo Seva Trust workspace. Add an org id as a fourth argument for another NGO.

## 3. Sign in and add your team

1. Run the API (`pnpm --filter @ngo-os/api dev`) and the portal (`pnpm --filter @ngo-os/web dev`).
2. Open http://localhost:3000 and sign in with that email and password.
3. Open **Team** → add each person with name, email, role and the suggested temporary password.
4. Share the temporary password privately (in person or by phone). Use **Reset password** if they forget.

## White-label branding

Each NGO deployment sets its own name, tagline, colour and logo in `apps/web/.env.local`:

```
NEXT_PUBLIC_BRAND_NAME=Seva Connect
NEXT_PUBLIC_BRAND_TAGLINE=Demo Seva Trust · staff portal
NEXT_PUBLIC_BRAND_COLOR=#2E3A87
NEXT_PUBLIC_BRAND_LOGO_URL=https://example.org/logo.png
```

All four are optional. Restart the portal after changing them.

## Later

Phone OTP for field staff (needs an SMS provider and DLT registration) and email magic links (need
custom SMTP) can be switched back on without changing the database or API: both already verify the
same Supabase tokens and use the same roles.
