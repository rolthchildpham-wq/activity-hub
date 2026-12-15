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
  const connectedApps = new WeakSet();

  function block(error) {
    window.__TOPKEY_TEST_EMULATOR_BLOCKED = true;
    window.__TOPKEY_TEST_EMULATOR_REQUESTED = false;
    delete window.__TOPKEY_POLICY_ENVIRONMENT;
    console.error('[TOPKEY TEST EMULATOR] Refusing unsafe emulator setup:', error);
    return false;
  }

  function assertDefaultProject() {
    if (!window.firebase?.initializeApp) {
      throw new Error('Firebase SDK is not loaded; emulator connection deferred.');
    }
    const apps = Array.isArray(firebase.apps) ? firebase.apps : [];
    const defaultApp = apps.length ? firebase.app() : null;
    if (defaultApp && defaultApp.options?.projectId !== PROJECT_ID) {
      throw new Error('Default Firebase app is not the demo emulator project.');
    }
    return defaultApp;
  }

  window.__TOPKEY_TEST_EMULATOR_CONFIG = Object.freeze({
    apiKey: 'demo-api-key', authDomain: PROJECT_ID + '.firebaseapp.com',
    databaseURL: 'http://' + DATABASE_HOST + ':' + DATABASE_PORT + '/?ns=' + PROJECT_ID,
    projectId: PROJECT_ID, appId: '1:000000000000:web:topkey-test-emulator'
  });

  function connect(appInstance) {
    try {
      const defaultApp = assertDefaultProject();
      const app = appInstance || defaultApp || firebase.initializeApp(window.__TOPKEY_TEST_EMULATOR_CONFIG);
      if (app.options?.projectId !== PROJECT_ID) {
        throw new Error('Requested Firebase app is not the demo emulator project.');
      }
      if (connectedApps.has(app)) {
        window.__TOPKEY_TEST_EMULATOR_REQUESTED = true;
        window.__TOPKEY_POLICY_ENVIRONMENT = 'emulator';
        return true;
      }
      if (typeof firebase.database === 'function') {
        firebase.database(app).useEmulator(DATABASE_HOST, DATABASE_PORT);
      }
      if (typeof firebase.auth === 'function') {
        firebase.auth(app).useEmulator(AUTH_URL, { disableWarnings: true });
      }
      connectedApps.add(app);
      window.__TOPKEY_TEST_EMULATOR_BLOCKED = false;
      window.__TOPKEY_TEST_EMULATOR_REQUESTED = true;
      window.__TOPKEY_POLICY_ENVIRONMENT = 'emulator';
      return true;
    } catch (error) {
      if (/SDK is not loaded/.test(String(error?.message || error))) throw error;
      return block(error);
    }
  }

  window.__TOPKEY_CONNECT_TEST_EMULATORS = () => connect();
  window.__TOPKEY_CONNECT_TEST_EMULATORS_FOR_APP = app => connect(app);

  if (window.firebase?.initializeApp) {
    connect();
  } else {
    // Mark intent only. The environment is not trusted until a demo-* app
    // has been verified and its Auth/Database clients are pointed at emulators.
    window.__TOPKEY_TEST_EMULATOR_REQUESTED = true;
  }
})();
