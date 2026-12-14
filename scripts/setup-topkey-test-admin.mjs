#!/usr/bin/env node
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getDatabase } from 'firebase-admin/database';

const TARGET_EMAIL = 'bacph.eng@gmail.com';
const UID = 'topkey-test-admin-bacph-eng-gmail-com';
const AUTH_ROOT = 'topkey_badminton_vnext_2026';
const SPORTS = ['football', 'volleyball', 'running', 'handmade', 'shuttle', 'cooking', 'badminton'];
const RESOURCES = [
  'dashboard', 'participants', 'registration', 'checkin', 'venues', 'schedule',
  'results', 'standings', 'officials', 'live', 'publicLinks', 'finance',
  'announcements', 'reports', 'audit', 'health', 'sportSettings', 'accounts',
  'roles', 'permissions', 'backup', 'restore', 'firewall', 'hubAppearance',
  'organizationConfig'
];
const ACTIONS = [
  'view', 'create', 'edit', 'delete', 'approve', 'publish', 'score', 'export',
  'manageAccess', 'backup', 'restore', 'configureSecurity'
];

function requireLocalEmulators() {
  const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST || '';
  const databaseHost = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '';
  const local = host => ['localhost', '127.0.0.1', '[::1]'].includes(String(host).split(':')[0]);
  if (!authHost || !databaseHost || !local(authHost) || !local(databaseHost)) {
    throw new Error('BLOCKED: set local FIREBASE_AUTH_EMULATOR_HOST and FIREBASE_DATABASE_EMULATOR_HOST. Production Firebase is never accepted.');
  }
  const projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID || 'demo-topkey-test';
  if (!projectId.startsWith('demo-') || projectId === 'topkey-badminton') {
    throw new Error('BLOCKED: test setup requires a demo-* Firebase Emulator project ID.');
  }
  const reset = process.argv.includes('--reset');
  const password = process.env.TOPKEY_TEST_ADMIN_PASSWORD || '';
  if (!reset && password.length < 12) {
    throw new Error('Set TOPKEY_TEST_ADMIN_PASSWORD to a test-only password of at least 12 characters.');
  }
  return { authHost, databaseHost, projectId, password, reset };
}

async function main() {
  const env = requireLocalEmulators();
  const app = initializeApp({
    projectId: env.projectId,
    databaseURL: 'http://' + env.databaseHost + '/?ns=' + env.projectId
  }, 'topkey-test-admin-setup');
  const auth = getAuth(app);
  const db = getDatabase(app);

  if (env.reset) {
    let existingUid = UID;
    try {
      const existing = await auth.getUserByEmail(TARGET_EMAIL);
      existingUid = existing.uid;
      await auth.deleteUser(existing.uid);
    } catch (error) {
      if (error?.code !== 'auth/user-not-found') throw error;
    }
    await db.ref(AUTH_ROOT + '/users/' + existingUid).remove();
    process.stdout.write(JSON.stringify({
      status: 'reset-in-emulator', environment: 'emulator',
      projectId: env.projectId, email: TARGET_EMAIL, productionChanged: false
    }, null, 2) + '\n');
    await app.delete();
    return;
  }

  let user;
  try {
    user = await auth.getUserByEmail(TARGET_EMAIL);
    user = await auth.updateUser(user.uid, {
      password: env.password,
      emailVerified: true,
      disabled: false,
      displayName: 'TOPKEY Test Admin'
    });
  } catch (error) {
    if (error?.code !== 'auth/user-not-found') throw error;
    try {
      const existingUid = await auth.getUser(UID);
      if (existingUid.email?.toLowerCase() !== TARGET_EMAIL) {
        throw new Error('The reserved test UID is already assigned to another email.');
      }
      user = await auth.updateUser(UID, {
        password: env.password, emailVerified: true, disabled: false,
        displayName: 'TOPKEY Test Admin'
      });
    } catch (uidError) {
      if (uidError?.code !== 'auth/user-not-found') throw uidError;
      user = await auth.createUser({
        uid: UID, email: TARGET_EMAIL, password: env.password,
        emailVerified: true, disabled: false, displayName: 'TOPKEY Test Admin'
      });
    }
  }

  const grants = [];
  for (const sportKey of SPORTS) {
    for (const resource of RESOURCES) {
      grants.push({
        effect: 'allow', environment: 'emulator', organizationId: '',
        sportKey, resource, actions: [...ACTIONS]
      });
    }
  }
  for (const resource of ['accounts', 'roles', 'permissions', 'backup', 'restore', 'firewall', 'hubAppearance', 'organizationConfig']) {
    grants.push({
      effect: 'allow', environment: 'emulator', organizationId: '',
      sportKey: '', resource, actions: [...ACTIONS]
    });
  }

  const profile = {
    uid: user.uid,
    email: TARGET_EMAIL,
    displayName: 'TOPKEY Test Admin',
    role: 'ADMIN',
    active: true,
    disabled: false,
    testOnly: true,
    environment: 'emulator',
    sportScopes: [...SPORTS],
    sportAccess: Object.fromEntries(SPORTS.map(key => [key, true])),
    sportScope: 'football',
    assignedSport: 'football',
    accessPolicy: { version: 1, grants },
    createdAt: Date.now(),
    updatedAt: Date.now(),
    setupSource: 'scripts/setup-topkey-test-admin.mjs'
  };

  await db.ref(AUTH_ROOT + '/users/' + user.uid).set(profile);
  process.stdout.write(JSON.stringify({
    status: 'created-or-updated-in-emulator',
    environment: 'emulator',
    projectId: env.projectId,
    email: TARGET_EMAIL,
    uid: user.uid,
    sportScopes: SPORTS,
    grantCount: grants.length,
    productionChanged: false
  }, null, 2) + '\n');
  await app.delete();
}

main().catch(error => {
  process.stderr.write('TOPKEY TEST ADMIN SETUP FAILED: ' + (error?.message || error) + '\n');
  process.exitCode = 1;
});
