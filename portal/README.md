# ICPC Damanhour - Training Companion

بوابة تدريب ICPC دمنهور: مشروع **MERN-style** — **React + Node.js + Express + PostgreSQL** — مربوط بالـ **Codeforces API** العام.

- الواجهة: React + Vite
- السيرفر: Node.js + Express
- قاعدة البيانات: **PostgreSQL** (الحسابات وإعدادات الأعضاء)
- بيانات التدريب (submissions, rating, contests): بتتجاب لحظيًا من Codeforces API

## الصفحات

- **Dashboard**: إحصائيات عامة (المسائل المحلولة، الـ rating، نسبة الـ upsolving)، المسابقات القادمة على Codeforces، آخر المحاولات، وتغطية المواضيع.
- **Statistical Analysis**: تحليل إحصائي (مش AI) لآخر محاولاتك: نقاط القوة والضعف حسب التاجات، نسبة القبول من أول محاولة، وتوصيات تدريب. الاسم القديم "AI Analysis" اتغير عشان يوصف اللي بيحصل فعلًا.
- **Upsolving**: قائمة المسائل اللي جربتها وما تحلتش، مع بحث وفلترة بالتاج والحالة وترقيم صفحات.
- **Roadmap**: منهج 16 أسبوع، كل أسبوع بيبني على اللي قبله والصعوبة بتطلع بالتدريج، ومعاه فيديوهات وقراءات لكل أسبوع. التقدم بيتحسب تلقائيًا من المسائل اللي حليتها على Codeforces.
- **Leaderboard**: ترتيب المجتمع. كل عضو سجل بهاندل Codeforces بيتترتب حسب الـ rating الحقيقي (بيتحدث كل 5 دقايق)، والترتيب (مثلًا #4 من 112) بيظهر في الداشبورد. تقدر تخفي نفسك من صفحة Profile.
- **Profile**: بيانات الحساب، ربط الهاندل بتاع Codeforces، وإعدادات الإشعارات.
- **Sign Up / Sign In**: التسجيل بيتأكد إن الهاندل موجود فعلًا على Codeforces قبل إنشاء الحساب.

## الجديد في v8

**1. اتشالت صفحة Team.** الصفحة والرابط و`/api/team` والترجمات كلها اتمسحت. جدول `team_members` فضل في الداتابيز زي ما هو (مش بنمسح داتا)، والكود مابقاش بيستخدمه.

**2. الـ Roadmap اتظبط.** ٧٥ مسألة على ١٥ أسبوع + أسبوع ١٦ محاكاة، كل مسألة اتراجعت على قائمة Codeforces الحقيقية (الاسم والـ rating)، والصعوبة بتطلع من 800 لحد 1900 من غير قفزات. كل أسبوع فيه هدف، فيديو أو اتنين، وقراءات. وفوق الصفحة كارت «تعمل إيه دلوقتي» بيقولك أول مسألة لسه ما اتحلتش.

**3. صورة البروفايل.** من صفحة Profile: رفع، تغيير، أو حذف. PNG أو JPEG أو WebP بحد أقصى 2 MB، والسيرفر بيتأكد من نوع الملف الحقيقي (مش الامتداد بس). الصورة بتتخزن في PostgreSQL (عمود `bytea`) فمفيش فولدر uploads ولا حاجة تتنسخ، وبتظهر في النافبار وفي الـ Leaderboard. الافتراضي هو الحروف الأولى من الاسم، ولو الصورة باظت بترجع للحروف.

**4. تأكيد الهاندل بالـ API key (الطريقة الأساسية).** العضو بيعمل API key من `codeforces.com/settings/api` ويحطه مع الـ secret في صفحة التأكيد. السيرفر بيبعت طلب موقّع (`apiSig` حسب توثيق Codeforces) لـ `user.status` مع `includeSources=true`، وCodeforces بس هي اللي بترجع الكود لو الـ key بتاع صاحب الهاندل. **الـ key والـ secret مش بيتخزنوا ولا بيتكتبوا في اللوج**؛ بنحفظ بس إن الهاندل متأكد، والطريقة، والوقت. الطلبات متفصولة بـ ثانيتين حسب حد Codeforces. لو الحساب مفيهوش أي submissions، العضو بيستخدم الطريقة التانية (كود في الـ First name). **ملحوظة:** في طريقة الكود، البوابة مش بتقدر تمسح الكود من Codeforces، فالعضو لازم يرجع اسمه بنفسه.

**5.** اتشال الشريط الأخضر «SOURCE: CODEFORCES API».

### الترقية من v7 إلى v8

الترقية دي **محتاجة `npm run db:migrate`** (أعمدة جديدة في `users` للصورة وطريقة التأكيد؛ مش بيمسح ولا بيغير أي عضو):

```bash
# 1. فك الضغط في فولدر جديد وانسخ ملف .env القديم
npm run install-all
npm run db:migrate
npm run build
npm start
```

---
## الجديد في v7

**1. الموبايل.** الموقع بقى يشتغل على التليفون زي الديسكتوب: النافبار بيتقفل ورا زرار (☰)، والجداول بتتحول لكروت كل صف فيها اسم العمود جنب القيمة، والكروت وجريد الفريق بيتستخدموا عمود واحد، وكل زراير اللمس ٤٤ بكسل على الأقل. اتجرب على عرض ٣٦٠ و٤٣٠ بكسل.

**2. تأكيد ملكية الهاندل.** التسجيل لسه بيطلب هاندل Codeforces. الجديد إن العضو يثبت إن الهاندل بتاعه:

1. من صفحة «تأكيد الهاندل» (أو من البروفايل) بياخد كود زي `ICPC-7K3Q2M`.
2. بيحطه في خانة **First name** في بروفايله على Codeforces ويحفظ.
3. بيرجع يضغط «حطيته، اتأكد دلوقتي» — السيرفر بيقرا البروفايل من الـ API العام، يلاقي الكود، ويأكد الحساب.

الكود صالح ٣٠ دقيقة، وينفع يلغي في أي وقت. لحد ما يتأكد، العضو بيستخدم كل الصفحات عادي، بس **الترتيب مش بيرتبه**: بيظهر في قسم «لسه مش متأكدين» من غير رقم. الهاندل الواحد مش ينفع يتسجل في حسابين.

**3. عربي/إنجليزي.** زرار اللغة في النافبار (وفي صفحة الدخول)، والاختيار محفوظ في المتصفح. الصفحة كلها بتتقلب RTL بالعربي: القوائم، الجداول، البارات، والفورمات. الترجمة بالعامية المصرية، ومصطلحات الكوميونيتي (rating، handle، submission) زي ما هي.

## الترقية من v6 إلى v7

الترقية دي **محتاجة migration** لأن فيها أعمدة جديدة في جدول `users`:

```bash
# 1. فك الضغط في فولدر جديد
# 2. انسخ ملف .env من الفولدر القديم للفولدر الجديد
npm run install-all
npm run db:migrate      # بيضيف أعمدة تأكيد الهاندل بس، ومش بيلمس أي عضو
npm run build
npm start
```

لو `db:migrate` طبع «Members before» و«Members after» بنفس الرقم، يبقى كل حاجة تمام. الأعضاء القدام كلهم هيبقوا «مش متأكدين» لحد ما كل واحد يأكد هاندله من البروفايل (دقيقة واحدة لكل واحد).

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
| `npm run db:migrate` | يطبّق `schema.sql` على داتابيز موجودة بالفعل من غير ما يمسح أي حاجة (ده أمر الترقية) |
| `npm test` | يشغل الاختبارات بتاعة `analysis.js` والـ rate limiter وحسابات الفريق |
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
| `team_members` | لحد صفين لكل عضو: الهاندلين بتوع زمايله في الفريق (slot 2 و 3). الهاندل بتاع العضو نفسه فاضل في `users.handle`، ولو الحساب اتمسح صفوف الفريق بتتمسح معاه |

- الإيميل عليه unique index على `lower(email)`، فمستحيل يتسجل نفس الإيميل مرتين بأي حالة حروف.
- كلمات السر بتتخزن **scrypt hash + salt**، مش نص صريح.
- بيانات Codeforces (submissions، rating، contests) مش متخزنة في الداتابيز، بتتجاب من الـ API وبتتكاش 60 ثانية في الذاكرة.

### إعادة تعيين الداتابيز

```bash
# من psql:
#   DROP DATABASE icpc_damanhour;
npm run db:init
```

## v6: تحسينات التصميم فقط

v6 تعديل في الشكل بس: مفيش تغيير في الداتابيز ولا في السلوك. الترقية من v5: فك الضغط، انسخ `.env`، `npm run install-all`، `npm run build`، `npm start`. مش محتاج `db:migrate`.

- الألوان: النصوص الصغيرة والرمادية اتفتحت واتكبّرت (11-13px بدل 9-10px).
- كل صفحة فيها عنصر رئيسي واحد بارز، والباقي أهدى.
- بارات التغطية في صفحة Team بقت بنسبة الحل الحقيقية (solved/attempted).
- الـ uppercase بقى لعناوين الأقسام بس.

## الترقية من نسخة قديمة (v4 → v5)

لو عندك نسخة شغالة بالفعل وفيها أعضاء مسجلين، **متعملش `db:init` جديد ولا تمسح الداتابيز**. الخطوات:

```bash
npm run install-all     # 1. مكتبات النسخة الجديدة
npm run db:migrate      # 2. يضيف جدول team_members بس، ويطبع عدد الأعضاء قبل وبعد
npm run build           # 3. بناء الواجهة من جديد
npm start               # 4. تشغيل السيرفر
```

`db:migrate` بيقرأ `server/schema.sql` وينفذه على نفس الداتابيز اللي في `.env`، وكل جملة فيه محمية بـ `IF NOT EXISTS`، فمفيش أي `DROP` ولا تعديل على `users`. الأمر بيطبع:

```
Members before the migration: 1
Schema applied. Tables present: settings, team_members, users
Members after the migration: 1
```

لو العدد اتغير، السكربت بيرجع بكود خطأ عشان تعرف قبل ما تكمل. متاح كمان في نسخة v4 من `server/schema.sql` إنك تنفذه بإيدك: `psql -d icpc_damanhour -f server/schema.sql`.

بعد الترقية: افتح الموقع، اعمل login بنفس الإيميل والباسورد (الحساب زي ما هو)، وافتح صفحة Team من الـ navbar.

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
- صفحة Statistical Analysis هي **إحصائيات محسوبة** من بيانات المحاولات (ليست نموذج ذكاء اصطناعي)، والاسم اتغير في v5 عشان يقول الحقيقة.
- مفيش أي حكم (judge) جوه الموقع: الحل والـ submit على Codeforces، والبادج في الـ navbar بيقول "SOURCE: CODEFORCES API" بدل "JUDGE: ONLINE".
- كل `/api` عليه rate limiting (240 طلب في الدقيقة لكل IP افتراضيًا)، والتسجيل/الدخول ليهم حد أضيق (10 محاولات كل 10 دقايق) عشان الباسوردات. الأرقام في `.env`، وتقدر تقفله بـ `RATE_LIMIT_ENABLED=false`.
- الاختبارات: `npm test` بتشغل `node --test` على `server/test/` من غير أي مكتبة زيادة (WA بس، AC، CE بس، مسألة من غير rating، والفريق).
- السيرفر بيخزن ردود الـ API مؤقتًا 60 ثانية احترامًا لحدود Codeforces.
- السيرفر بيفضل شغال حتى لو الداتابيز مش متصلة، وبيرجع خطأ 503 برسالة واضحة بدل stack trace.

---

# English

React + Node.js training portal for ICPC Damanhour, connected to the public Codeforces API. Accounts and preferences are stored in **PostgreSQL**; Codeforces data is fetched live.

## What changed in v8

- **Team feature removed**: page, nav link, `/api/team`, strings. The `team_members` table is left in the database untouched and no longer used.
- **Roadmap rebuilt**: 75 problems over 15 weeks plus a week-16 simulation, each checked against the live Codeforces problemset (name and rating). Ratings ramp 800 to 1900 with no jumps. Every week has a goal, videos and readings, and a "what to do next" card.
- **Profile photo**: upload, replace or remove on the Profile page. PNG, JPEG or WebP, up to 2 MB, validated by file signature. Stored in PostgreSQL (`bytea`), so there is no uploads folder. Shown in the navbar and leaderboard; initials are the default and the fallback for a broken image.
- **API-key handle verification (primary)**: a signed `user.status` request with `includeSources=true`. The key and secret are never stored or logged; only the verified flag, method and time are kept. Calls are spaced 2 seconds apart. Accounts with no submissions use the profile-token method. With the token method the portal cannot clear the first-name field on Codeforces, so the member restores it manually.
- The green "SOURCE: CODEFORCES API" badge was removed.

### Upgrading from v7

`npm run db:migrate` **is required** (new columns on `users`; no member data is changed):

```bash
npm run install-all
npm run db:migrate
npm run build
npm start
```

Note: the older v4 to v7 sections below mention the Team page, which no longer exists.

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
- `team_members` — up to two rows per member: the Codeforces handles of their teammates (slots 2 and 3). The member's own handle stays on `users.handle`; deleting an account removes its team rows.

## What changed in v6 (design only)

No database change and no behaviour change. To upgrade from v5: unzip, copy your `.env`, `npm run install-all`, `npm run build`, `npm start`. `db:migrate` is not needed (running it is harmless).

- Contrast: small grey text is brighter and larger (11-13px instead of 9-10px). Text is 17.7:1, secondary 12.8:1, muted 8.4:1 against the background.
- Hierarchy: one dominant element per page (gold border, larger type); other panels use lighter borders and quieter headings.
- Team coverage bars show the real solve rate for each topic (solved / attempted), with the number next to the bar.
- Uppercase letter-spaced labels are kept for section headers only.

## Upgrading an existing v4 database

If you already run the portal with registered members, do not create a fresh database and do not run anything that drops tables:

```bash
npm run install-all     # 1. dependencies for the new version
npm run db:migrate      # 2. adds team_members only, prints the member count before and after
npm run build           # 3. rebuild the React client
npm start               # 4. start the server
```

`db:migrate` applies `server/schema.sql` to the database named in `.env`. Every statement is guarded with `IF NOT EXISTS`, so no row in `users` is touched, and the script prints the member count before and after the change (and exits non-zero if the count moved). You can also apply it by hand with `psql -d icpc_damanhour -f server/schema.sql`.

After the upgrade, sign in with the same email and passcode and open the Team page from the navbar.

## What changed in v5

- **Team page** (`/team`): add up to two teammate Codeforces handles (each verified against the API, same as sign-up), then see each member's rating and solved count, the team average rating, tag coverage across the three, and the tags nobody on the team has solved. Stored in the new `team_members` table.
- **New-member guidance**: when a handle has no submissions yet, the Dashboard, Upsolving, Analysis and Roadmap explain that there is no data and point to Roadmap week 1 instead of showing bare zeros.
- **Honest labels**: "AI Analysis" is now "Statistical Analysis" (it is plain statistics), and the static "JUDGE: ONLINE" badge is now "SOURCE: CODEFORCES API". Nothing on the site claims a judge that does not exist.
- **Engineering**: `npm test` runs real tests for `analysis.js` (WA-only, AC, CE-only, no-rating problems, empty history), the team summary and the rate limiter; the API now has per-IP rate limiting, with tighter buckets on sign-up/sign-in and team saves.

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
