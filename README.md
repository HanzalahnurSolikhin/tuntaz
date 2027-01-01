# Tuntaz

Task tracker untuk mengelola fitur magang Minasa Upa. Dibuat sebagai web statis tanpa proses build.

## Fitur

- Dashboard jumlah task, status, tenggat, dan progres per project.
- Task tracker dengan pencarian, filter, dan task yang dikelompokkan per project.
- Task selesai dicoret pada nama dan deskripsi, lalu bisa dibuka kembali lewat checkbox.
- Priority board dengan empat kolom ringkas dan daftar task selesai yang bisa dilipat.
- Link web, GitHub utama, PRD, dan dokumen pendukung per project.
- Impor dan ekspor file Excel `.xlsx`, termasuk isi project dan link pada tiap baris.
- Login email menggunakan tautan sekali pakai Supabase; hanya email yang tercatat di allowlist database dapat membaca atau mengubah task.
- Perubahan task disinkronkan antarsesi lewat Supabase Realtime. Data lokal lama dimigrasikan ketika akun pertama kali mengisi database kosong.

## Menjalankan lokal

Buka `index.html` di browser. Impor dan ekspor Excel memakai SheetJS dari CDN, jadi fitur tersebut memerlukan koneksi internet.

## Supabase

- Jalankan `supabase/schema.sql` di SQL Editor proyek Supabase.
- Tambahkan email anggota lewat SQL Editor secara privat. File `supabase/private-members.sql` diabaikan Git dan tidak masuk repo.
- Di Authentication → URL Configuration, masukkan URL deploy sebagai Site URL dan Redirect URL agar magic link kembali ke Tuntaz.
- Aktifkan provider Email. Supabase Auth mengirim link masuk; akun yang tidak ada di `tuntaz_members` tidak dapat mengakses data.

## Hosting Vercel

Impor repository `HanzalahnurSolikhin/tuntaz` di Vercel dan gunakan root project. Situs tidak memerlukan proses build. Setelah mendapat domain Vercel, daftarkan domain itu di URL Configuration Supabase.

Progress task tersinkron realtime saat anggota memperbarui Tuntaz. GitHub belum menjadi sumber progress otomatis; untuk itu task perlu dipetakan ke GitHub Issues/Projects atau workflow yang disepakati.
