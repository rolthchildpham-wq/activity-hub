# TOPKEY Test Admin Setup — bacph.eng@gmail.com

This procedure creates the requested test administrator only inside Firebase Auth + Realtime Database Emulator. It does not create, edit or grant access to any production Firebase account.

## Safety boundary

- The emulator project must use a demo project ID, default: demo-topkey-test.
- The setup script refuses to run unless both Auth and Database Emulator hosts are local loopback hosts.
- The web application only switches to emulator mode on localhost or 127.0.0.1 with the explicit query parameter topkey-emulator=1.
- On hosted domains, including topkey-activity-management.web.app and EdgeOne, that query parameter is ignored.
- The test administrator receives an ADMIN role only in the emulator database, with explicit policy grants whose environment is emulator.
- If those test grants are copied to production, the central policy evaluator denies them because the environment does not match. Never copy the emulator profile into production.
- Choose a test-only password locally. It is read from an environment variable and is never committed or printed.

## Start the emulators

From the repository root, start the local Auth, Database and Hosting emulators from the TOPKEY Firebase project directory:

```bash
cd topkey
firebase emulators:start --only auth,database,hosting --project demo-topkey-test
```

Open the local Hub using the emulator switch:

```text
http://127.0.0.1:5000/index.html?topkey-emulator=1
```

To open a sport directly, keep the same query parameter and use its route, for example:

```text
http://127.0.0.1:5000/sports/vnext/index.html?sport=football&topkey-emulator=1
```

The emulator bootstrap connects Auth at 127.0.0.1:9099 and Realtime Database at 127.0.0.1:9000 using project demo-topkey-test. Do not remove the loopback and query checks.

## Create or update the test account

In a second terminal, from the repository root:

```bash
npm install --no-save firebase-admin@13
export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
export FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000
export GCLOUD_PROJECT=demo-topkey-test
export TOPKEY_TEST_ADMIN_PASSWORD='choose-a-unique-test-only-password'
node scripts/setup-topkey-test-admin.mjs
```

The script creates or updates the emulator Auth user for bacph.eng@gmail.com, verifies the email in the emulator, and writes the matching profile under:

```text
topkey_badminton_vnext_2026/users/topkey-test-admin-bacph-eng-gmail-com
```

The profile receives all seven sport scopes and explicit emulator-only grants for the Hub's sport resources and central System Admin functions. The script prints the emulator UID and grant count, not the password.

Then sign in at the local emulator Hub with:
- Email: bacph.eng@gmail.com
- Password: the value you chose for TOPKEY_TEST_ADMIN_PASSWORD

## Reset the test account

With the same local emulator hosts and project ID:

```bash
node scripts/setup-topkey-test-admin.mjs --reset
```

This deletes the emulator Auth user and its matching shared profile only.

## Current limitation

The setup script and localhost emulator wiring are committed, but the test account has not been created in a running emulator from this ChatGPT session. The local emulator must be started on the machine that will use it, and the password must be chosen there. No production user/profile has been changed.
