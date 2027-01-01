# Bengal Semi accounts

The public site stays at [Bengal Semi](https://shahriyer-oyon.github.io/bengal-semi-ai/). Account access is gated by account/config.js. A missing provider stays off and the site accepts no passwords in guest mode. No certificates are issued. Badges reflect lab completion as marked by the learner.

## Supabase setup

1. Use a dedicated project for Bengal Semi. Run [workspaces.sql](workspaces.sql) as the database owner. The migration enables row-level security and limits each authenticated user to their own workspace. No anonymous database reads or writes are granted.
2. In [URL configuration](https://supabase.com/dashboard/project/_/auth/url-configuration) set the site URL to the English dashboard and allow both of these exact redirects.
   - https://shahriyer-oyon.github.io/bengal-semi-ai/dashboard.html
   - https://shahriyer-oyon.github.io/bengal-semi-ai/dashboard-bn.html
3. Enable the [email provider](https://supabase.com/docs/guides/auth/passwords) and Confirm email. Configure [SMTP](https://supabase.com/docs/guides/auth/auth-smtp) for public email delivery. Keep confirmation and recovery templates using the Supabase confirmation URL. The client uses PKCE. Open email links in the browser that requested them.
4. For [Google](https://supabase.com/docs/guides/auth/social-login/auth-google) and [GitHub](https://supabase.com/docs/guides/auth/social-login/auth-github), copy the exact Supabase Auth callback URL to the respective OAuth console. Set the Google authorized JavaScript origin to https://shahriyer-oyon.github.io. Enter client secrets only in the provider settings in Supabase. Use a separate production app for each provider.
5. In [config.js](../bengal-semi-ai/account/config.js) set the project URL without a trailing slash and the public key beginning with sb_publishable_. Leave `discover` on. Each time the user opens Sign in, the dashboard reads enabled providers from the project’s public Auth settings. Configure both redirects before enabling social providers or setting `emailLinks` to true. Registration requires signups and email confirmation to be enabled. Keep `teamMail` true until a public email service is working. This flag displays a notice and does not change delivery permissions. Never put a private or service role key, OAuth client secret, email password or database password in Git or a web form on this site.
6. Verify real email confirmation, resend, password reset and both providers on the deployed origin. Check that two accounts cannot read each other's rows. Test sign-out and conflict handling from a second browser. A successful login should activate the cloud status and the sync control in the dashboard.

## Storage

Guests keep their previous browser storage. A signed-in session and its cached workspace stay within one tab. A single-use sign-in verifier is shared across tabs for email callbacks. Signed-in edits are queued for sync. Pending changes can be lost when closing the tab before sync. Reload the dashboard on the other device or use Sync now to pull the latest version. A stale write prompts the user to choose a version. Download a backup first. Guest imports are explicit and skip existing labs and item IDs.

The database contains a snapshot of lab work, selected design files, portfolio text and preferences. Avoid saving confidential or proprietary data. The workspace has a 2.4 MB client limit. The export only contains learning data. Use the original design tool for complete project ZIPs. A complete account deletion in Supabase also deletes the corresponding workspace.

## Code

The bundled SDK is the official @supabase/auth-js 2.121.0 browser build. Licenses are in account/THIRD_PARTY.txt. Rebuild with esbuild from its dist/module/index.js entry as a minified IIFE named BengalAuth for ES2021. Use a trusted dedicated origin before expanding access to sensitive data. GitHub Pages paths under a common hostname share browser storage.
