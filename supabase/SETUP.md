# Switching on accounts

The site works without this. These steps turn on sign-up, sync, the public boards and the admin tools.

1. Create a project at supabase.com.
2. In the SQL Editor, run these in order: `schema.sql`, `web_sync.sql`, `waitlist.sql`, `community.sql`, `photo_limit.sql`, `pr_board.sql`.
3. Authentication settings for the Email provider:
   - Confirm email: on
   - Minimum password length: 8
   - Required characters: "Letters and digits". The site also asks for a special character. The dashboard has no
     choice for exactly letters, digits and symbols, so that last part is checked in the browser only.
   - Require current password when changing it: off
   - Secure password change (re-sign-in after 24 hours): off
   - Leaked password protection: on (needs the Pro plan or above)
4. Multi-factor: leave TOTP (authenticator app) enabled. It shows a QR code that any authenticator app can scan.
5. New free projects cannot edit email templates until custom SMTP is set up (step 6), so do that first. Until then,
   emails carry a link instead of a code: sign-up still works by clicking it, but forgot password and email-code
   sign-in do not.

   Email templates "Confirm signup", "Magic Link" and "Reset Password": show the code with `{{ .Token }}`.
6. Set up custom SMTP. The built-in email sender only reaches your own project team and allows very few messages.
7. Put the project URL and the **anon (publishable)** key in `website/config.js`. Never the service_role or secret key.
8. Host the `website` folder on an https address and set it as the Site URL.

## Your owner account

1. On your site, open Account, create your account and enter the emailed code.
2. Turn on two-step sign-in. Save the key it shows somewhere safe.
3. Put your email in `make_admin.sql` and run it in the SQL Editor. It should return one row.
4. Reload the Account page and open the admin tools.

## What admins can do

| Action | Owner | Admin |
|---|---|---|
| Make or remove admins | yes | no |
| Suspend, restore, remove, block members | yes | yes |
| Require a new password, reset two-step | yes | yes |
| Do any of these to an admin | yes | no |

Nobody can act on the owner or on their own account. Every action is logged.

## Test once after setup

With a second email, check: sign up, sign in, forgot password (with and without two-step sign-in), a forced new
password, suspend and restore, and remove and block.

## If you lose your authenticator

In the SQL Editor: `delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'you@example.com');`
then sign in and turn two-step on again.

## Password rules

At least 8 characters with a letter, a number and a special character. No expiry on a timer, and common or breached
passwords are refused. Supabase enforces the length, letters and digits, and the breach check if leaked password
protection is on. The special character and the site's own breach and common-password checks run in the browser.

NIST SP 800-63B-4 asks for 15 characters when a password is the only sign-in step, so encourage two-step sign-in.

## Not done yet

CAPTCHA on sign-up, and Sign in with Apple or Google.
