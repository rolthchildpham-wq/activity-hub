// Cấu hình Firebase kết nối project topkey-badminton (không tự bật khi còn placeholder).
(function () {
  const cfg = {
    apiKey: "YOUR_API_KEY",
    authDomain: "topkey-badminton.firebaseapp.com",
    databaseURL: "https://topkey-badminton-default-rtdb.firebaseio.com",
    projectId: "topkey-badminton",
    storageBucket: "topkey-badminton.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID",
    enabled: false,
    roots: {
      users: "topkey_badminton_vnext_2026/users",
      rolePresets: "topkey_badminton_vnext_2026/rolePresets",
      security: "topkey_badminton_vnext_2026/security",
      sports: {
        badminton: "topkey_badminton_vnext_2026",
        football: "topkey_football_vnext_2026",
        volleyball: "topkey_volleyball_vnext_2026",
        running: "topkey_running_vnext_2026",
        handmade: "topkey_handmade_vnext_2026",
        shuttle: "topkey_shuttle_vnext_2026",
        cooking: "topkey_cooking_vnext_2026",
        vlog: "topkey_vlog2026"
      }
    }
  };
  cfg.isConfigured = Boolean(
    cfg.enabled &&
    cfg.apiKey && !cfg.apiKey.startsWith("YOUR_") &&
    cfg.appId && !cfg.appId.startsWith("YOUR_")
  );
  window.TOPKEY_FIREBASE_CONFIG = cfg;
})();
