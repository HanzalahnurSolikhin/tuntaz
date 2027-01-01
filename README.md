# Tuntaz

Task tracker untuk mengelola fitur magang Minasa Upa. Dibuat sebagai web statis tanpa proses build.

## Fitur

- Dashboard jumlah task, status, tenggat, dan progres per project.
- Task tracker dengan pencarian, filter, dan task yang dikelompokkan per project.
- Task selesai dicoret pada nama dan deskripsi, lalu bisa dibuka kembali lewat checkbox.
- Priority board dengan empat kolom ringkas dan daftar task selesai yang bisa dilipat.
- Link web, GitHub utama, PRD, dan dokumen pendukung per project.
- Kalender bulanan untuk menandai tanggal due date.
- Impor dan ekspor file Excel `.xlsx`, termasuk isi project dan link pada tiap baris.
- Data tersimpan di `localStorage` browser yang sedang dipakai; data RuangTugas lama dimigrasikan otomatis.

## Menjalankan lokal

Buka `index.html` di browser. Impor dan ekspor Excel memakai SheetJS dari CDN, jadi fitur tersebut memerlukan koneksi internet.

## Hosting Netlify

Hubungkan repository ke Netlify dan gunakan publish directory `.`. Tidak ada command build.

## Catatan penyimpanan

Situs statis menyimpan perubahan di browser/perangkat yang dipakai. Sinkronisasi bersama dan pembaruan progres otomatis dari GitHub memerlukan layanan backend/API dan konfigurasi akses.
