self.addEventListener('push', function(e){
    self.registration.showNotification("🏥 Medicine Reminder",{
        body:"Time to take your medicine!",
        icon:"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='45' fill='%232563eb'/><text x='50' y='60' font-size='50' fill='white' text-anchor='middle'>💊</text></svg>",
        tag: "medicine-reminder",
        requireInteraction: true
    });
});

self.addEventListener('install', function(e) {
    e.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', function(e) {
    e.waitUntil(self.clients.claim());});
