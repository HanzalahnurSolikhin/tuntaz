# RuangTugas

Task tracker ringan untuk mengelola fitur magang Minasa Upa. Dibuat sebagai web statis tanpa proses build.

## Fitur

- Dashboard jumlah task, status, tenggat, dan progres per project.
- Task tracker dengan pencarian dan filter status/prioritas.
- Task selesai diredupkan dan dicoret, lalu bisa dibuka kembali lewat checkbox.
- Priority board dengan kolom tinggi, sedang, rendah, ditunda, selesai, dan belum diatur.
- Kalender bulanan untuk menandai tanggal due date.
- Impor dan ekspor file Excel `.xlsx`.
- Data tersimpan di `localStorage` browser yang sedang dipakai.

## Menjalankan lokal

Buka `index.html` di browser. Impor dan ekspor Excel memakai SheetJS dari CDN, jadi fitur tersebut memerlukan koneksi internet.

## Hosting Netlify

Hubungkan repository ke Netlify dan gunakan publish directory `.`. Tidak ada command build.

## Catatan penyimpanan

Versi ini menyimpan data pada browser/perangkat yang dipakai. Situs statis tidak menyinkronkan perubahan antaranggota tim. Sinkronisasi bersama dan pembaruan progres otomatis dari GitHub memerlukan layanan backend/API dan konfigurasi akses.
