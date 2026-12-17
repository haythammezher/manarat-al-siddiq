# Manarat Al-Siddiq | منارة الصدّيق

Arabic RTL progressive web application for Abu Bakr Al-Siddiq Mosque, Haret Al-Naameh, Lebanon. Founded 1907 CE / 1325 AH. Imam: Sheikh Tarek Wafic Mezher (فضيلة الشيخ طارق وفيق مزهر).

**Live app:** [Manarat Al-Siddiq](https://manarat-al-siddiq.airymirth3.chatgpt.site/)

## Repository contents
- `web/`: responsive PWA, mosque identity and approved images, Lebanon prayer-time calculation, Quran reader and reciters, adhkar, ruqyah, reminders, mosque programmes and media library.
- `worker/`: server routes, role-based administration, prayer schedules, review workflow, and R2 multipart media uploads, playback and downloads.
- `drizzle/`: ordered D1/SQLite schema migrations and migration journal.
- `scripts/build.mjs`: embeds static assets and compiles the deployable Worker at `dist/server/index.js`.
- `tests/`: automated API, schema, frontend rendering, prayer reminders, Quran, adhkar, email validation and media tests.
- `.github/workflows/ci.yml`: builds and tests commits and pull requests. It does not deploy anything.

## Requirements and checks

Use Node.js 24 or later. The app has no third-party npm runtime dependencies.

```sh
npm run build
npm test
```

The tests use real local SQLite with synthetic data and an in-memory R2 simulation. They do not modify the live mosque database or uploads.

## Hosting and security

The existing site runs on ChatGPT Sites with Cloudflare Workers, D1 (`DB`) and R2 (`BUCKET`). GitHub stores source code; GitHub Pages alone cannot run the backend, authentication, live database or media uploads.

**Do not deploy this server directly as an unauthenticated public Worker.** Its current identity resolution relies on verified platform identity headers injected by the existing Sites authentication layer. Independent hosting needs a real auth integration that verifies identity server-side, rejects spoofed identity headers, securely bootstraps the owner and retains all authorization checks.

For an authorized Sites deployment, keep the existing D1 and R2 bindings and migration history. The export intentionally omits the live project's internal ID from `.openai/hosting.json`; insert only the project ID supplied by the authorized hosting account. The owner's email is configured privately via the `MOSQUE_OWNER_EMAIL` runtime secret, never committed to Git. Production database and media objects are not part of this source export.

Do not publish private questions, staff identities, registrations, actual uploaded files, database dumps, account credentials, secrets or tokens. Public images and mosque branding remain subject to the rights of the mosque and their original owners. No open-source license is assigned by this export.

## GitHub

Recommended: a **private** repository named `manarat-al-siddiq`. Extract the archive, open its top-level project folder in a terminal, then initialize Git.

```sh
git init -b main
git add .
git commit -m "Initial Manarat Al-Siddiq source export"
```

With GitHub CLI installed and authenticated on your own computer:

```sh
gh repo create manarat-al-siddiq --private --source=. --remote=origin --push
```

Alternatively create an empty private repository on GitHub and use its actual remote URL:

```sh
git remote add origin https://github.com/YOUR-USERNAME/manarat-al-siddiq.git
git push -u origin main
```

Never paste access tokens into this README or commit them. Uploading this source snapshot does not migrate existing users, roles, videos, questions or live data, and does not change the public URL or QR code. The source export is not automatically synchronized with ChatGPT Sites.

## دليل مختصر بالعربية

هذا المستودع يحتوي على آخر نسخة من شيفرة تطبيق منارة الصدّيق، بما فيها المكتبة المرئية والصوتية ومواقيت الصلاة والأذكار ولوحة الإدارة. تم استبعاد بيانات المستخدمين والملفات المرفوعة وقاعدة البيانات الفعلية ومفاتيح الوصول. يُنصح بمستودع خاص. يبقى التطبيق العامل على رابط المسجد الحالي؛ نقل الاستضافة يستلزم إعداد خادم وقاعدة بيانات وتخزين ونظام دخول آمن مستقل.
