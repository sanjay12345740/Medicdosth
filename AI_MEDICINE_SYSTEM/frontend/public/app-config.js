// App configuration for web + mobile builds.
//
// apiBaseUrl rules:
// - Web (served by the Node server): keep empty to use same-origin "/api/...".
// - Android (Capacitor): default to the Android emulator -> host loopback.
// - Override anytime by setting localStorage "apiBaseUrl".
//
// Examples for apiBaseUrl:
// - Android emulator (backend on your PC): "http://10.0.2.2:3000"
// - Real phone on same Wi-Fi (backend on your PC): "http://192.168.1.20:3000"
// - Production: "https://your-domain.com"
(function () {
  function isCapacitorNative() {
    try {
      return !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
    } catch (_) {
      return false;
    }
  }

  function readOverride() {
    try {
      const raw = localStorage.getItem('apiBaseUrl');
      return typeof raw === 'string' ? raw.trim() : '';
    } catch (_) {
      return '';
    }
  }

  let apiBaseUrl = '';

  const override = readOverride();
  if (override) {
    apiBaseUrl = override;
  } else if (isCapacitorNative()) {
    // Default for Android emulator. Change via localStorage override for real devices/production.
    apiBaseUrl = 'http://10.0.2.2:3000';
  }

  window.APP_CONFIG = { apiBaseUrl };
})();
