# Ludo Admin Panel — React + API starter

বাংলা React/Vite অ্যাডমিন প্যানেল এবং Express + SQLite API একই প্রজেক্টে রাখা হয়েছে। আপলোড করা গেমটি `public/game.html` হিসেবে অন্তর্ভুক্ত আছে। লগইন এখন যোগ করা হয়নি—আপনার নির্দেশ অনুযায়ী পরে করা যাবে।

## চালু করার নিয়ম

Node.js 20+ ইনস্টল করে প্রজেক্ট ফোল্ডারে:

```bash
npm install
```

টার্মিনাল ১-এ API চালু করুন:

```bash
npm run api
```

টার্মিনাল ২-এ React চালু করুন:

```bash
npm run dev
```

তারপর Vite যে local URL দেখাবে (সাধারণত `http://localhost:5173`) সেটি খুলুন। API health check: `http://localhost:4000/api/health`.

Production frontend build:

```bash
npm run build
```

## কী আছে

- Dashboard summary, player list, ad report, coin management, shop management, game preview
- Express REST API এবং SQLite database (`data/ludo.sqlite`)
- User create/update API, shop create/update API
- API না থাকলে আগের React UI-র local demo mode
- API mode চালু করতে `.env.example` কপি করে `.env` বানিয়ে `VITE_API_BASE_URL=/api` রাখুন

## গুরুত্বপূর্ণ সীমাবদ্ধতা

- এই প্যাকেজটি backend starter; এখনো কোনো production server বা database host-এ deploy করা হয়নি। SQLite ফাইল এই সার্ভারেই থাকবে।
- লগইন/অ্যাডমিন অথেনটিকেশন ইচ্ছাকৃতভাবে নেই। ইন্টারনেটে প্রকাশ করার আগে authentication, authorization, HTTPS, rate limiting, input validation এবং backup যোগ করা আবশ্যক। বর্তমানে public admin API-তে যে কেউ প্রবেশ করতে পারে—তাই এটি public deployment-এর জন্য নিরাপদ নয়।
- AdMob SDK, Google AdMob রিপোর্ট API বা Server-Side Verification (SSV) এখনো সংযুক্ত নয়। প্রকৃত impression/revenue দেখানোর আগে AdMob-এর রিপোর্টিং ও SSV server-side যাচাই যুক্ত করতে হবে। Browser/localStorage-এর ad counter-কে আসল ad view ধরা যাবে না।
- ডেমো ডেটা আসল খেলোয়াড় বা আয় নয়। API/DB-তে ইউজার যোগ না হওয়া পর্যন্ত বাস্তব তালিকা ফাঁকা থাকবে।
- AdMob-এর rewarded-ad policy-তে বিজ্ঞাপন দেখার বিনিময়ে নগদ/ক্যাশ-সমতুল্য পুরস্কার সীমাবদ্ধ। তাই বিজ্ঞাপন দেখার সংখ্যার সঙ্গে বিকাশ/নগদ cash payout request যুক্ত করা হয়নি। এই প্যানেলে কয়েন ও cosmetic game shop ব্যবস্থাপনা আছে।

## API endpoints

- `GET /api/health`
- `GET /api/admin/summary`
- `GET /api/admin/users`
- `POST /api/admin/users` — `{ "id":"U1001", "name":"Player", "phone":"" }`
- `PATCH /api/admin/users/:id` — `{ "coins":150 }` অথবা `{ "name":"New name" }`
- `GET /api/admin/ads/report`
- `GET /api/admin/ads/users`
- `GET /api/admin/shop`
- `POST /api/admin/shop` — `{ "name":"Ruby Pawn", "price":250, "kind":"গুটি", "active":true }`
- `PUT /api/admin/shop/:id` — একই item fields

Ad event insertion must be implemented in a server-side AdMob SSV callback after validating Google's signature; do not accept ad-view counts directly from the game client.
