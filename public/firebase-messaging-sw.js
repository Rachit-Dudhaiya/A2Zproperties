// Give the service worker access to Firebase Messaging.
importScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyDv8Dw-j9Rfx4gh07yuJUR-cFM6rk1-8qo',
  authDomain: 'atozproperties-5ab23.firebaseapp.com',
  projectId: 'atozproperties-5ab23',
  storageBucket: 'atozproperties-5ab23.firebasestorage.app',
  messagingSenderId: '56304541545',
  appId: '1:56304541545:web:424911292cb60baf3127f8',
  measurementId: 'G-NP0YY5BYJV',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notificationTitle =
    (payload && payload.notification && payload.notification.title) || 'A TO Z Properties';

  const link =
    (payload && payload.fcmOptions && payload.fcmOptions.link) ||
    (payload && payload.data && payload.data.link) ||
    '/dashboard';

  const tag =
    payload && payload.data && payload.data.refId
      ? `${payload.data.type || 'alert'}-${payload.data.refId}`
      : undefined;

  const notificationOptions = {
    body: (payload && payload.notification && payload.notification.body) || '',
    icon: (payload && payload.notification && payload.notification.image) || '/az-logo-clean.png',
    badge: '/az-logo-clean.png',
    tag,
    renotify: true,
    data: { url: link },
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();

  const rawUrl = (event.notification.data && event.notification.data.url) || '/dashboard';
  let url;
  try {
    url = new URL(rawUrl, self.location.origin).href;
  } catch (e) {
    url = self.location.origin + '/dashboard';
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          client.focus();
          if ('navigate' in client) return client.navigate(url);
          return client;
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
});
