# KeuanganKu — Catatan Keuangan Bulanan

Website pencatatan keuangan bulanan simpel untuk Muhammad: uang bulanan/anggaran,
pemasukan, dan pengeluaran.

Fitur:
- Ringkasan per bulan: total pemasukan, total pengeluaran, sisa bulan ini.
- Anggaran uang bulanan per bulan, dengan progress terpakai dan sisa anggaran.
- Catat uang masuk/keluar: nominal (ada tombol nominal cepat), kategori, tanggal, catatan.
- Kategori pemasukan: Uang Bulanan, Kerja/Freelance, Hadiah, Lainnya.
- Kategori pengeluaran: Makan, Transport, Kuliah, Kos/Tempat Tinggal,
  Pulsa/Internet, Belanja, Hiburan, Kesehatan, Lainnya.
- Pengeluaran terbesar per kategori, cari dan filter catatan, edit/hapus.
- Pindah bulan dengan tombol ‹ › atau pemilih bulan.
- Data tersimpan di `localStorage` browser perangkat masing-masing
  (tanpa database, tanpa login).
- PWA: bisa dipasang sebagai pintasan/aplikasi di layar utama HP
  setelah website online (HTTPS).

## Cara menjalankan di laptop

Buka `index.html` langsung, atau jalankan server lokal dari folder ini:

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000`.

## Cara online-kan (GitHub + Vercel, seperti TugasKu)

1. Buat repository baru di GitHub, misalnya `keuanganku`.
2. Upload/push semua isi folder ini ke repository tersebut (branch `main`).
3. Di Vercel: Add New → Project → Import repository `keuanganku`
   → preset **Other** → Deploy.
4. Buka link Vercel-nya di HP.

## Cara buat pintasan di layar utama HP

- **Chrome Android:** buka link website → ketuk tombol
  **Pasang di Layar Utama** bila muncul, atau menu
  **⋮ → Tambahkan ke Layar utama / Instal aplikasi**.
- **Safari iPhone:** buka link website → ketuk
  **Bagikan → Tambahkan ke Layar Utama**.
