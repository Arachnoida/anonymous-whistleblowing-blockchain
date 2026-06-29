# UAT Checklist

## Skenario 1: Pelapor Mengirim Laporan

| ID | Langkah | Ekspektasi |
|---|---|---|
| UAT-01 | Buka halaman Submit Report | Form tampil dengan lengkap |
| UAT-02 | Isi judul, kategori, lokasi, tanggal, deskripsi | Input diterima |
| UAT-03 | Upload file bukti | Nama file tampil |
| UAT-04 | Klik Submit | Sistem mengembalikan report ID dan tracking code |
| UAT-05 | Cek database | Metadata laporan tersimpan |
| UAT-06 | Cek storage | File laporan dan bukti tersimpan dalam format terenkripsi |

## Skenario 2: Pelapor Mengecek Status

| ID | Langkah | Ekspektasi |
|---|---|---|
| UAT-07 | Masukkan tracking code valid | Status laporan tampil |
| UAT-08 | Masukkan tracking code salah | Sistem menampilkan pesan tidak ditemukan |

## Skenario 3: Investigator Membuka Dashboard

| ID | Langkah | Ekspektasi |
|---|---|---|
| UAT-09 | Masukkan token investigator valid | Dashboard menampilkan daftar laporan |
| UAT-10 | Masukkan token salah | Akses ditolak |
| UAT-11 | Buka detail laporan | Data laporan terdekripsi dan hash diverifikasi |

## Skenario 4: Verifikasi Integritas

| ID | Langkah | Ekspektasi |
|---|---|---|
| UAT-12 | Buka laporan valid | Status integritas valid |
| UAT-13 | Ubah file terenkripsi secara manual | Sistem menandai laporan sebagai TAMPERED saat diverifikasi |

## Skenario 5: Update Status

| ID | Langkah | Ekspektasi |
|---|---|---|
| UAT-14 | Investigator update status ke UNDER_REVIEW | Status berubah di SQLite dan blockchain jika aktif |
| UAT-15 | Pelapor cek tracking code | Status terbaru tampil |

## Catatan Evaluasi

Sistem dianggap lolos UAT MVP jika:

1. Pelapor dapat submit laporan tanpa akun.
2. Tracking code dapat digunakan untuk cek status.
3. Data sensitif tidak tersimpan plaintext.
4. Hash dapat diverifikasi.
5. Investigator membutuhkan token untuk akses.
6. Status dapat diperbarui dan dilacak.
