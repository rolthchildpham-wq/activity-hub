/* Local-only Firebase Emulator bootstrap for TOPKEY test setup.
 * This file intentionally does nothing on hosted domains or without the explicit query flag.
 */
(() => {
  'use strict';
  const host = String(location.hostname || '').toLowerCase();
  const localHost = host === 'localhost' || host === '127.0.0.1';
  const requested = new URLSearchParams(location.search || '').get('topkey-emulator') === '1';
  if (!localHost || !requested) return;

  const PROJECT_ID = 'demo-topkey-test';
  const DATABASE_HOST = '127.0.0.1';
  const DATABASE_PORT = 9000;
  const AUTH_URL = 'http://127.0.0.1:9099';
  window.__TOPKEY_TEST_EMULATOR_REQUESTED = true;
  window.__TOPKEY_POLICY_ENVIRONMENT = 'emulator';
  window.__TOPKEY_TEST_EMULATOR_CONFIG = Object.freeze({
    apiKey: 'demo-api-key', authDomain: PROJECT_ID + '.firebaseapp.com',
    databaseURL: 'http://' + DATABASE_HOST + ':' + DATABASE_PORT + '/?ns=' + PROJECT_ID,
    projectId: PROJECT_ID, appId: '1:000000000000:web:topkey-test-emulator'
  });
  const connectedApps = new WeakSet();

  function connect(appInstance) {
    if (!window.firebase?.initializeApp) {
      throw new Error('Firebase SDK is not loaded; emulator connection deferred.');
    }
    const app = appInstance || (firebase.apps.length ? firebase.app() : firebase.initializeApp(window.__TOPKEY_TEST_EMULATOR_CONFIG));
    if (app.options?.projectId !== PROJECT_ID) {
      throw new Error('Refusing emulator mode: an app was initialized for a non-emulator project.');
    }
    if (connectedApps.has(app)) return true;
    if (typeof firebase.database === 'function') {
      firebase.database(app).useEmulator(DATABASE_HOST, DATABASE_PORT);
    }
    if (typeof firebase.auth === 'function') {
      firebase.auth(app).useEmulator(AUTH_URL, { disableWarnings: true });
    }
    connectedApps.add(app);
    return true;
  }

  window.__TOPKEY_CONNECT_TEST_EMULATORS = () => connect();
  window.__TOPKEY_CONNECT_TEST_EMULATORS_FOR_APP = app => connect(app);
  if (window.firebase?.initializeApp) {
    try { connect(); }
    catch (error) { console.error('[TOPKEY TEST EMULATOR]', error); }
  }
})();
