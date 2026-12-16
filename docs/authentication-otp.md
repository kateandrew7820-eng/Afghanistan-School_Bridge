# SchoolBridge email OTP configuration

The client uses Supabase Auth OTP verification; it does not mint or store its own verification tokens. Local Supabase configuration and templates are in `supabase/config.toml` and `supabase/templates/`.

## Hosted Supabase project

Hosted Auth settings are not deployed by this repository's migrations, frontend builds, or edits to `supabase/config.toml`. This is why a stale hosted reset template can keep sending a reset link after the app code changes. Apply these settings in the Supabase Dashboard for the project used by the production `VITE_SUPABASE_URL`:

1. In **Authentication → Providers → Email**, enable email signups and **Confirm email**.
2. In **Authentication → Email Templates → Confirm signup**, set the subject to `SchoolBridge email verification code` and use the contents of `supabase/templates/confirmation.html`. Keep `{{ .Token }}`; remove `{{ .ConfirmationURL }}` and any other active verification link.
3. In **Authentication → Email Templates → Reset password**, set the subject to `Your SchoolBridge verification code` and replace the entire message body with only `{{ .Token }}` (the exact contents of `supabase/templates/recovery.html`). Do not include `{{ .ConfirmationURL }}`, a reset button, or any other body text.
4. In **Authentication → URL Configuration**, set the Site URL to the SchoolBridge production origin and keep redirect allow-list entries limited to trusted SchoolBridge origins. The OTP forms do not request an email redirect URL.
5. Set email OTP length to 6 digits, OTP expiry to 3600 seconds (or a shorter policy-approved value), resend frequency to 30 seconds, and a suitably restrictive token-verification rate limit. Ensure the project has a working custom SMTP provider if its built-in email service cannot deliver or customize these templates.

The confirmation and recovery templates are separate. Updating only one leaves the other flow link-based. Do not change magic-link, invitation, or email-change templates as part of this upgrade.

## Behavior and safety

- Signup codes are checked with `verifyOtp({ type: 'signup' })`; recovery codes use `verifyOtp({ type: 'recovery' })`. A valid recovery code signs the user in and routes them to the destination allowed by their verified profile; no password-reset form is shown.
- Recovery requests display a neutral state and do not disclose whether an address exists. Codes and passwords remain in component memory only and are not written to URLs, browser storage, or logs.
- Supabase is responsible for one-time token verification, expiry, server-side rate limiting, and session creation. The client also enforces a 30-second resend cooldown and prevents duplicate in-flight submissions.
- Email verification does not assign elevated roles or approve an organizational profile. The existing profile setup, approval hierarchy, and post-auth routing remain authoritative.

The local Supabase config enables email confirmation and the six-digit OTP settings for `supabase start`. Hosted template and Auth settings must still be applied manually as described above; they cannot be confirmed or changed from this repository. In particular, set the hosted email OTP length to 6 and replace the hosted Reset password template before expecting production email to contain only the code.
