# Supabase Auth email: reset password

Password-reset emails are sent by Supabase Auth. The React app can choose the
`redirectTo` URL, but **Site URL**, the **Redirect URLs** allow list, and the
**email HTML** live in the Supabase dashboard. MCP auth is currently unavailable,
so these dashboard steps have to be done by hand.

Production site: `https://www.cycollects.com`

## Why a reset link can open localhost

Two separate settings can cause this:

1. **The request was made on localhost.** Until this change, `resetPasswordForEmail`
   used `window.location.origin`. A reset requested from `http://localhost:3000`
   therefore asked Supabase to send the customer back to
   `http://localhost:3000/reset-password`.
2. **Supabase fell back to Site URL.** If `redirectTo` is missing or is not on the
   Redirect URLs allow list, Auth silently uses **Site URL**. New projects often
   still have Site URL set to `http://localhost:3000`. In that case a reset
   requested on production can still open localhost.

The app now keeps the localhost origin only for local testing. Any other host
uses `https://www.cycollects.com/reset-password` (or `REACT_APP_PUBLIC_SITE_URL`
when that env var is a valid http(s) URL). Dashboard URL configuration still
has to match, or Auth will ignore the app’s `redirectTo`.

## Dashboard: URL Configuration

Open the project → **Authentication** → **URL Configuration**.

### Site URL

Set Site URL to the production origin customers actually use:

```
https://www.cycollects.com
```

Do **not** leave Site URL as `http://localhost:3000`. Site URL is the fallback
when a redirect is missing or not allowed.

### Redirect URLs

Add every URL the app may send in `redirectTo`. Include localhost for local
testing **and** production:

```
http://localhost:3000/reset-password
http://localhost:3000/**
http://127.0.0.1:3000/reset-password
http://127.0.0.1:3000/**
https://www.cycollects.com/reset-password
https://www.cycollects.com/**
https://cycollects.com/reset-password
https://cycollects.com/**
```

`/**` is useful for local development. For production, keep the exact
`/reset-password` path on the list as well.

If you use Vercel preview deployments for Auth testing, add those preview
origins too, for example `https://*-*.vercel.app/**`. The app currently sends
non-localhost reset emails to the production origin, so preview allow-list
entries are only needed if you later point `redirectTo` at a preview host.

Save the URL Configuration page after editing.

## Dashboard: Reset Password email template

The current inbox message is still the dashboard template: a purple header, a
white rounded square with the letter **C**, “CY Collects”, and “Trading Cards”.
That C-in-a-box mark is not the approved ghost wordmark. There is no email
template in the previous repo tree; Auth templates are stored in Supabase.

1. Open **Authentication** → **Email Templates** → **Reset Password**.
2. Set the subject to: `Reset your CY Collects password`
3. Replace the body with the full HTML in
   [`supabase/templates/reset-password.html`](../supabase/templates/reset-password.html).
4. Keep `{{ .ConfirmationURL }}` in the button and fallback link. That is the
   Supabase verify URL that later redirects to `/reset-password`.
5. Save the template.
6. Request a **new** reset email. Older messages still contain the previous
   link and branding.

The template loads the approved assets from production:

- Ghost mark: `https://www.cycollects.com/logo192.png`
- White wordmark: `https://www.cycollects.com/cy-collects-logo-white.png`
- Brand purple: `#7D78A3`

## App redirect behaviour

`src/contexts/AuthContext.tsx` calls `getPasswordResetRedirectUrl()`:

| Where the reset was requested | `redirectTo` |
| --- | --- |
| `http://localhost:3000` | `http://localhost:3000/reset-password` |
| `http://127.0.0.1:3000` | `http://127.0.0.1:3000/reset-password` |
| `https://www.cycollects.com` | `https://www.cycollects.com/reset-password` |
| Any other host (apex, preview) | `https://www.cycollects.com/reset-password` |

Optional override: set `REACT_APP_PUBLIC_SITE_URL` to a full http(s) origin.
Localhost still uses the local origin so `npm start` testing keeps working.

After changing dashboard URLs or the template, send a fresh reset from
production and confirm the link opens `https://www.cycollects.com/reset-password`.
