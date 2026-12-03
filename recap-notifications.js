self.addEventListener("notificationclick", event => {
  const data = event.notification.data;
  if (data?.type !== "gym-log-open-recap" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(data.month)) return;
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL(self.registration.scope);
    const windows = await self.clients.matchAll({ type: "window" });
    const client = windows.find(windowClient => {
      const current = new URL(windowClient.url);
      return current.origin === target.origin && current.pathname.startsWith(target.pathname);
    });
    if (client) {
      await client.focus();
      client.postMessage({ type: data.type, month: data.month });
      return;
    }
    target.searchParams.set("recap", data.month);
    await self.clients.openWindow(target.href);
  })());
});
