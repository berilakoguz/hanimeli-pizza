# Hanımeli Pizza · Orders and reservations

**Joint project by [Beril Akoğuz](https://github.com/berilakoguz) and [Emre Yel](https://github.com/EmreYel141202).**

A restaurant storefront with a menu, cart, reservation form and Express fallback for local order capture.

## Try a local order

```sh
npm ci --omit=dev
npm start
```

Open http://127.0.0.1:3000 and use fictional details. The [Express server](server.js) records demo orders and reservations in separate JSON Lines files in the ignored data folder. The server only listens on the local machine.

| Request | Behavior |
| --- | --- |
| POST /api/order | Check cart and customer fields, then record the order |
| POST /api/reservation | Check the requested date, time and party details |
| GET /api/notification-status | Inspect the local notification configuration |

The [storefront](public/app.js) and [business panel](public/isletme.js) also contain optional Firebase integration. Cloud configuration is empty, and notification credentials are excluded. Local testing needs no cloud account. The business panel depends on a separately configured Firebase project.

This is a demonstration. Review staff permissions, server-side pricing and notification settings before using a deployment with real customer data.

The local smoke check verified that an empty cart returns HTTP 400, while a sample order and reservation each return HTTP 200 with outbound notifications disabled.
