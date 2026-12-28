// Shows order alerts. It has no fetch handler on purpose: pages are never cached,
// so a new version of the site always shows at once.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    // Phones block a site whose push shows nothing, so show the plain one below.
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Hamid Afandi", {
      body: data.body || "",
      tag: data.tag,
      lang: data.lang,
      dir: "auto",
      icon: "/brand/app-192.png",
      badge: "/brand/app-badge.png",
      vibrate: [200, 100, 200],
      data: { url: data.url || "/app" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/app", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: "window" });
      // Reuse a dashboard that is already open, but never replace a page someone is filling in elsewhere.
      const dashboard = open.find((c) => /^\/(ar|en)\/admin(\/orders.*)?$/.test(new URL(c.url).pathname));
      if (dashboard) {
        try {
          const moved = await dashboard.navigate(url);
          if (moved) return await moved.focus();
        } catch {
          // Fall through to a new window.
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});
