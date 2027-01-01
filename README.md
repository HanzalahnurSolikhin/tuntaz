# Tuntaz

Task tracker untuk mengelola fitur magang Minasa Upa. Dibuat sebagai web statis tanpa proses build.

## Fitur

- Dashboard jumlah task, status, tenggat, dan progres per project.
- Task tracker dengan pencarian, filter, dan task yang dikelompokkan per project.
- Task selesai dicoret pada nama dan deskripsi, lalu bisa dibuka kembali lewat checkbox.
- Priority board dengan empat kolom ringkas dan daftar task selesai yang bisa dilipat.
- Link web, GitHub utama, PRD, dan dokumen pendukung per project.
- Impor dan ekspor file Excel `.xlsx`, termasuk isi project dan link pada tiap baris.
- Login memakai Google Identity Services (GIS) untuk memperoleh ID token, lalu Supabase `signInWithIdToken`; hanya email yang tercatat di allowlist database dapat membaca atau mengubah task.
- Perubahan task disinkronkan antarsesi lewat Supabase Realtime. Data lokal lama dimigrasikan ketika akun pertama kali mengisi database kosong.

## Menjalankan lokal

Buka `index.html` di browser. Impor dan ekspor Excel memakai SheetJS dari CDN, jadi fitur tersebut memerlukan koneksi internet.

## Supabase

- Jalankan `supabase/schema.sql` di SQL Editor proyek Supabase.
- Tambahkan email anggota lewat SQL Editor secara privat. File `supabase/private-members.sql` diabaikan Git dan tidak masuk repo.
- Buat OAuth Client ID Google untuk web dan masukkan ke `GOOGLE_CLIENT_ID` di `app.js` (atau sediakan `window.TUNTAZ_GOOGLE_CLIENT_ID` sebelum app.js). Tambahkan Authorized JavaScript origin `https://tuntaz-one.vercel.app` di Google Cloud.
- Di Authentication → Sign In / Providers → Google, aktifkan Google dan masukkan Client ID serta Client Secret dari Google Cloud. Nonce validation tetap aktif: GIS mengirim SHA-256 nonce dan Supabase memvalidasi raw nonce.
- Di Authentication → URL Configuration, masukkan `https://tuntaz-one.vercel.app/**` sebagai Redirect URL. Sesuaikan bila domain Vercel berbeda.
- Anggota masuk memakai akun Google; akun yang tidak ada di `tuntaz_members` tidak dapat membaca atau mengubah task.
- PIC task dipilih dari Hanz, Gabriel, dan Fajar. Progress otomatis memakai URL Issue/PR yang ditambahkan per task.
- Progress otomatis membaca checklist Markdown pada field GitHub Issue / PR tiap task dan memperbarui data Tuntaz berkala. Issue tertutup berarti 100%; Issue terbuka menghitung item `[x]` dibagi seluruh item `- [ ]` / `- [x]`. GitHub API publik tidak membutuhkan token untuk repo publik, tetapi memiliki rate limit.

## Email notifications

`supabase/functions/task-email-notify` sends a transactional email to the member allowlist after task inserts, updates, or deletes. Recipients are loaded server-side from `tuntaz_members` and sent as BCC.

1. Create a Resend account and verify the sending domain.
2. Set Edge Function secrets: `RESEND_API_KEY`, `TUNTAZ_WEBHOOK_SECRET`, and `TUNTAZ_MAIL_FROM` (for example, `Tuntaz <notify@your-verified-domain>`). Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions.
3. Deploy with `supabase functions deploy task-email-notify --project-ref <project-ref>`.
4. In Supabase Database → Webhooks, create an `INSERT`, `UPDATE`, and `DELETE` webhook on `public.tuntaz_tasks` targeting the deployed function URL. Add headers `Content-Type: application/json` and `x-tuntaz-webhook-secret` with the same secret value.

The function does not expose the member addresses, Resend key, or service role key to the browser. See [Supabase email Edge Functions](https://supabase.com/docs/guides/functions/examples/send-emails) and [Database Webhooks](https://supabase.com/docs/guides/database/webhooks).

## Hosting Vercel

Impor repository `HanzalahnurSolikhin/tuntaz` di Vercel dan gunakan root project. Situs tidak memerlukan proses build. Setelah mendapat domain Vercel, daftarkan domain itu di URL Configuration Supabase.

Progress task tersinkron realtime saat anggota memperbarui Tuntaz. Task dengan GitHub Issue/PR memetakan persen otomatis dari checklist Markdown; Issue tertutup = 100%.
