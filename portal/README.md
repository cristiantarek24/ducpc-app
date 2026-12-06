# ICPC Damanhour - Training Companion

بوابة تدريب ICPC دمنهور: مشروع **MERN-style** — **React + Node.js + Express + PostgreSQL** — مربوط بالـ **Codeforces API** العام.

- الواجهة: React + Vite
- السيرفر: Node.js + Express
- قاعدة البيانات: **PostgreSQL** (الحسابات وإعدادات الأعضاء)
- بيانات التدريب (submissions, rating, contests): بتتجاب لحظيًا من Codeforces API

## الصفحات

- **Dashboard**: إحصائيات عامة (المسائل المحلولة، الـ rating، نسبة الـ upsolving)، المسابقات القادمة على Codeforces، آخر المحاولات، وتغطية المواضيع.
- **AI Analysis**: تحليل تلقائي لآخر محاولاتك: نقاط القوة والضعف حسب التاجات، نسبة القبول من أول محاولة، وتوصيات تدريب.
- **Upsolving**: قائمة المسائل اللي جربتها وما تحلتش، مع بحث وفلترة بالتاج والحالة وترقيم صفحات.
- **Roadmap**: منهج تدريب 16 أسبوع، والتقدم فيه بيتحسب تلقائيًا من المسائل اللي حليتها على Codeforces.
- **Leaderboard**: ترتيب المجتمع. كل عضو سجل بهاندل Codeforces بيتترتب حسب الـ rating الحقيقي (بيتحدث كل 5 دقايق)، والترتيب (مثلًا #4 من 112) بيظهر في الداشبورد. تقدر تخفي نفسك من صفحة Profile.
- **Profile**: بيانات الحساب، ربط الهاندل بتاع Codeforces، وإعدادات الإشعارات.
- **Sign Up / Sign In**: التسجيل بيتأكد إن الهاندل موجود فعلًا على Codeforces قبل إنشاء الحساب.

## المتطلبات

- **Node.js** نسخة 18 أو أحدث
- **PostgreSQL** نسخة 12 أو أحدث (محلي، أو نسخة مستضافة مجانية زي Neon أو Supabase)
- اتصال بالإنترنت (بيانات Codeforces بتتجاب لحظيًا)

## التشغيل في 5 خطوات

```bash
npm run install-all     # 1. تثبيت مكتبات السيرفر والواجهة
cp .env.example .env    # 2. إعدادات الاتصال (املأ PGPASSWORD)
npm run db:init         # 3. إنشاء قاعدة البيانات والجداول
npm run build           # 4. بناء الواجهة
npm start               # 5. تشغيل السيرفر
```

بعدها افتح: http://localhost:4000

على Windows (Command Prompt) استخدم `copy .env.example .env` بدل `cp`.

### أوامر إضافية

| الأمر | بيعمل إيه |
| --- | --- |
| `npm run db:check` | يتأكد إن الاتصال شغال ويطبع السيرفر والداتابيز والمستخدم وعدد الأعضاء |
| `npm run db:init` | ينشئ الداتابيز والجداول لو مش موجودة (آمن يتكرر) |
| `npm run db:seed` | يضيف أعضاء تجريبيين بهاندلات Codeforces حقيقية عشان الترتيب يبان (اختياري) |
| `npm run db:seed -- --remove` | يشيل الأعضاء التجريبيين |
| `npm run server` + `npm run client` | وضع التطوير (السيرفر 4000 وواجهة Vite على 5173) |

## إعداد PostgreSQL (مرة واحدة على كل جهاز)

### أ) قاعدة بيانات محلية

**Windows:** نزّل الـ installer من موقع PostgreSQL، وسطّبه، وفي خطوة الباسورد حدد باسورد للمستخدم `postgres` واحفظه (هو اللي هيبقى `PGPASSWORD`).

**Ubuntu / Debian:**

```bash
sudo apt install postgresql
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'اختار-باسورد';"
```

**Docker (أسرع طريقة ومش محتاجة تسطيب):**

```bash
docker run --name icpc-pg -e POSTGRES_PASSWORD=اختار-باسورد -e POSTGRES_DB=icpc_damanhour -p 5432:5432 -d postgres:16
```

في الحالة دي `PGUSER=postgres` و`PGPASSWORD` هي الباسورد اللي كتبته، والداتابيز جاهزة خلاص (`db:init` هيقولك موجودة ويضيف الجداول بس).

### ب) قاعدة بيانات مستضافة (مجانية)

1. اعمل حساب على **Neon** (neon.tech) أو **Supabase** (supabase.com) واعمل مشروع جديد.
2. من لوحة التحكم انسخ **Connection string** بالشكل:
   `postgresql://user:password@host/dbname?sslmode=require`
3. حطها في `.env` في السطر `DATABASE_URL=` (أو وزّع القيم على `PGHOST` و`PGPORT` و`PGDATABASE` و`PGUSER` و`PGPASSWORD`).
4. سيب `PGSSL=true` (أو `sslmode=require` جوه اللينك) عشان الاتصال المشفر.

على الاستضافة، الداتابيز بتكون موجودة بالفعل، فالـ `npm run db:init` هيضيف الجداول جواها بس من غير ما ينشئ حاجة.

## ملف `.env`

كل إعدادات الاتصال بتتقرأ من `.env` في جذر المشروع، ومفيش أي مسار أو إعداد ثابت جوه الكود. `.env` مش بيتعمله commit (موجود في `.gitignore`)، و`.env.example` هو اللي بيتشارك.

| المتغير | الافتراضي | يعني إيه |
| --- | --- | --- |
| `DATABASE_URL` | (فاضي) | connection string كامل. لو متحدد، بياخد الأولوية وبيلغي باقي إعدادات `PG*` |
| `PGHOST` | `localhost` | اسم/عنوان السيرفر |
| `PGPORT` | `5432` | البورت |
| `PGDATABASE` | `icpc_damanhour` | اسم الداتابيز (الـ `db:init` بينشئها لو مش موجودة) |
| `PGUSER` | `postgres` | اسم المستخدم |
| `PGPASSWORD` | `CHANGE_ME` | الباسورد (لازم تملأه) |
| `PGSSL` | `false` | `true` مع الاستضافة (Neon/Supabase/Railway) |
| `PGSSL_REJECT_UNAUTHORIZED` | `false` | خليها `false` لو شهادة السيرفر مش موثوقة عندك |
| `PG_MAINTENANCE_DB` | `postgres` | داتابيز مؤقتة بيستخدمها `db:init` وقت إنشاء داتابيزك |
| `PORT` | `4000` | بورت السيرفر |

لو عندك داتابيز بالاسم ده بالفعل، حدد اسمها في `PGDATABASE` والـ `db:init` هيضيف الجداول جواها من غير ما يعمل واحدة جديدة.

## قاعدة البيانات

الملف `server/schema.sql` فيه كل الجداول، والـ `npm run db:init` بينشئ الداتابيز (لو مش موجودة) وبعدها بينفّذ الملف. كل الجمل محمية بـ `IF NOT EXISTS`، فالتشغيل المتكرر مش بيبوّظ حاجة. تقدر كمان تنفّذه بإيدك:

```bash
psql -d icpc_damanhour -f server/schema.sql
```

| الجدول | فيه إيه |
| --- | --- |
| `users` | عضو لكل صف: الاسم، الإيميل، هاندل Codeforces، `salt` + `pass_hash` (scrypt)، تاريخ التسجيل، و3 أعمدة تفضيلات: `contest_reminders`, `include_in_leaderboard`, `email_editorials` |
| `settings` | مفاتيح/قيم صغيرة. فيها مفتاح توقيع الجلسات (`token_secret`) اللي بيتعمل أول تشغيل، فالتوكنات تفضل شغالة بعد أي restart |

- الإيميل عليه unique index على `lower(email)`، فمستحيل يتسجل نفس الإيميل مرتين بأي حالة حروف.
- كلمات السر بتتخزن **scrypt hash + salt**، مش نص صريح.
- بيانات Codeforces (submissions، rating، contests) مش متخزنة في الداتابيز، بتتجاب من الـ API وبتتكاش 60 ثانية في الذاكرة.

### إعادة تعيين الداتابيز

```bash
# من psql:
#   DROP DATABASE icpc_damanhour;
npm run db:init
```

## للمشروع الجماعي (Teammates)

كل واحد على جهازه يعمل الخطوات دي مرة واحدة:

1. نزّل **Node.js 18+** و**PostgreSQL** (محلي أو حساب مجاني على Neon).
2. `npm run install-all`
3. `cp .env.example .env` (أو `copy` على Windows) واملأ `PGPASSWORD`، وغيّر `PGHOST`/`PGPORT`/`PGDATABASE`/`PGUSER` لو مختلفين عندك. لو بتستخدم استضافة، حط `DATABASE_URL` وسيب `PGSSL=true`.
4. `npm run db:init` — ينشئ الداتابيز والجداول بأمر واحد، مفيش SQL هتلزقه.
5. `npm run build && npm start` ثم افتح http://localhost:4000

قبل ما تعمل push، اتأكد إن `git status` مش بيوري `.env` ولا `node_modules` ولا أي `*.log`. أي إعداد خاص بجهازك مكانه `.env` بس، ومش بيتعمله commit.

## المشاكل الشائعة

السيرفر بيطبع سبب المشكلة ونصيحة للحل، وكمان `GET /api/health` بيرجع نفس الرسالة بصيغة JSON.

| الرسالة | الحل |
| --- | --- |
| `password authentication failed for user "postgres"` | الباسورد غلط في `.env`؛ صلّح `PGPASSWORD` (أو الباسورد جوه `DATABASE_URL`) |
| `role "..." does not exist` | اسم المستخدم غلط في `PGUSER` |
| `database "..." does not exist` | شغّل `npm run db:init` |
| `relation "users" does not exist` | الجداول مش موجودة، شغّل `npm run db:init` |
| `ECONNREFUSED 127.0.0.1:5432` | خدمة PostgreSQL واقفة، أو البورت غلط |
| `timeout expired` / `Connection terminated due to connection timeout` | السيرفر مش متاح من الشبكة، أو محتاج SSL: خلي `PGSSL=true` |
| `self signed certificate` / `certificate verify failed` | خلي `PGSSL_REJECT_UNAUTHORIZED=false` |
| `The server does not support SSL connections` | خلي `PGSSL=false` (سيرفر محلي بدون SSL) |
| `sorry, too many clients already` | قلّل `PG_POOL_MAX` في `.env` |
| `EADDRINUSE` على البورت 4000 | فيه نسخة شغالة بالفعل؛ اقفلها أو غيّر `PORT` في `.env` |

## ملاحظات تقنية

- كل بيانات Codeforces من الـ **API العام** (user.info, user.status, user.rating, contest.list) بدون مفاتيح. التحليلات بتتحسب من آخر 2000 submission تقريبًا.
- صفحة AI Analysis هي **إحصائيات محسوبة** من بيانات المحاولات (ليست نموذج ذكاء اصطناعي).
- السيرفر بيخزن ردود الـ API مؤقتًا 60 ثانية احترامًا لحدود Codeforces.
- السيرفر بيفضل شغال حتى لو الداتابيز مش متصلة، وبيرجع خطأ 503 برسالة واضحة بدل stack trace.

---

# English

React + Node.js training portal for ICPC Damanhour, connected to the public Codeforces API. Accounts and preferences are stored in **PostgreSQL**; Codeforces data is fetched live.

## Requirements

- Node.js 18+
- PostgreSQL 12+ (local install, Docker, or a free hosted one such as Neon or Supabase)
- Internet access for the Codeforces API

## Quick start

```bash
npm run install-all     # install server and client packages
cp .env.example .env    # on Windows: copy .env.example .env
# edit .env and set PGPASSWORD
npm run db:init         # create the database and its tables
npm run build           # build the React client
npm start               # http://localhost:4000
```

Check the connection at any time with `npm run db:check`, or open `http://localhost:4000/api/health`.

## PostgreSQL setup (once per machine)

**Local.** Install PostgreSQL (Windows installer, `sudo apt install postgresql`, or `docker run --name icpc-pg -e POSTGRES_PASSWORD=... -e POSTGRES_DB=icpc_damanhour -p 5432:5432 -d postgres:16`). Set `PGPASSWORD` to the password you chose.

**Hosted (free tiers).** Create a project on Neon or Supabase, copy its connection string, and put it in `DATABASE_URL` in `.env`, keeping `sslmode=require` (or set `PGSSL=true`). The database already exists there, so `db:init` only adds the tables.

## Configuration

Everything connection-related comes from `.env` at the project root; no machine-specific values are hardcoded. `.env` is git-ignored, `.env.example` is committed.

| Variable | Default | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | (empty) | Full connection string. When set, it wins over the `PG*` values |
| `PGHOST` | `localhost` | Server host |
| `PGPORT` | `5432` | Port |
| `PGDATABASE` | `icpc_damanhour` | Database name (`db:init` creates it when missing) |
| `PGUSER` | `postgres` | Login role |
| `PGPASSWORD` | `CHANGE_ME` | Password (must be filled in) |
| `PGSSL` | `false` | `true` for hosted providers |
| `PGSSL_REJECT_UNAUTHORIZED` | `false` | Keep `false` when the server certificate is not locally trusted |
| `PG_MAINTENANCE_DB` | `postgres` | Database `db:init` uses while checking for / creating yours |
| `PORT` | `4000` | Web server port |

If you already have a database under another name, point `PGDATABASE` at it: `db:init` only adds the tables and never drops anything.

## Database

`server/schema.sql` holds the schema. `npm run db:init` creates the database if it is missing and applies that file; every statement is guarded, so re-running is safe. You can also apply it by hand: `psql -d icpc_damanhour -f server/schema.sql`.

- `users` — one row per member: name, email, Codeforces handle, `salt` + `pass_hash` (scrypt), created date, and three preference columns (`contest_reminders`, `include_in_leaderboard`, `email_editorials`). A unique index on `lower(email)` makes duplicate sign-ups impossible whatever the capitalisation.
- `settings` — key/value store; holds the session token secret created on first start, so sessions survive restarts.

`npm run db:seed` optionally adds demo members with real Codeforces handles so the leaderboard is not empty; `npm run db:seed -- --remove` deletes them.

## For teammates

1. Install Node.js 18+ and PostgreSQL (local, Docker, or a free Neon project).
2. `npm run install-all`
3. `cp .env.example .env`, then fill in `PGPASSWORD` and adjust the connection settings if yours differ. For a hosted database, set `DATABASE_URL` and `PGSSL=true`.
4. `npm run db:init` — one command, no SQL to paste.
5. `npm run build && npm start`, then open http://localhost:4000.

Before pushing, confirm `git status` does not list `.env`, `node_modules`, or log files.

## Troubleshooting

The server prints a plain-language reason plus a hint, and `GET /api/health` returns the same message as JSON. Common cases: wrong password (`password authentication failed`), wrong role (`role "..." does not exist`), missing database or tables (`database "..." does not exist`, `relation "users" does not exist` → run `npm run db:init`), server not running (`ECONNREFUSED`), network or SSL problems (`timeout expired`, `self signed certificate` → `PGSSL=true`, `PGSSL_REJECT_UNAUTHORIZED=false`), too many connections (`PG_POOL_MAX`), or port 4000 already in use (`PORT`).
