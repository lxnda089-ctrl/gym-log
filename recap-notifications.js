const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
const content = {
  recap: ["Dein GYM LOG Recap ist da!", "Entdecke deinen Trainingsmonat."],
  rest_timer: ["Satzpause beendet!", "Zeit für deinen nächsten Satz."],
  test: ["Testbenachrichtigung", "Deine GYM LOG Push-Benachrichtigungen funktionieren!"],
};

self.addEventListener("push", event => {
  let data;
  try { data = event.data?.json(); } catch { return; }
  if (!data || !Object.hasOwn(content, data.type)) return;
  if (data.type === "recap" && !monthPattern.test(data.month)) return;
  const [title, body] = content[data.type];
  event.waitUntil(self.registration.showNotification(title, {
    body: data.type === "recap" && typeof data.body === "string" ? data.body : body,
    tag: "gym-log-" + (data.type === "recap" ? "recap-" + data.month : data.type),
    icon: new URL("icons/icon-192.png", self.registration.scope).href,
    data: { type: "gym-log-push", destination: data.type, month: data.month },
  }));
});

self.addEventListener("notificationclick", event => {
  const data = event.notification.data;
  const destination = data?.type === "gym-log-open-recap" ? "recap" :
    data?.type === "gym-log-push" ? data.destination : "";
  if (!Object.hasOwn(content, destination) || (destination === "recap" && !monthPattern.test(data.month))) return;
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL(self.registration.scope);
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const client = windows.find(windowClient => {
      const current = new URL(windowClient.url);
      return current.origin === target.origin && current.pathname.startsWith(target.pathname);
    });
    if (client) {
      await client.focus();
      client.postMessage({ type: "gym-log-push", destination, month: data.month });
      return;
    }
    if (destination === "recap") target.searchParams.set("recap", data.month);
    else target.searchParams.set("push", destination);
    await self.clients.openWindow(target.href);
  })());
});
