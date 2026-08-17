Berikut versi README yang lebih santai, ramah pemula, dan terdengar seperti catatan proyek pribadi:

---

#  SmartReceipt Tracker

Aplikasi simpel buat bantu catat keuangan harian secara otomatis lewat foto struk belanja. Dibangun pakai React dan proses baca teksnya (*OCR*) berjalan langsung di browser tanpa perlu server backend khusus.

---

##  Cara Menjalankan Proyek

Aplikasi ini bersifat *client-side*, jadi cara menjalankannya cukup fleksibel:

### 1. Cara Paling Praktis (Tanpa Install Apa-apa)

Tinggal buka file `index.html` langsung di browser (Chrome, Firefox, Edge, atau Safari).

---

### 2. Pakai Local Server (Vite)

Kalau mau utak-atik kode dan butuh fitur *live reload*:

1. Buka terminal di folder proyek.
2. Install dependensi:
```bash
npm install

```


3. Jalankan server lokal:
```bash
npm run dev

```


4. Buka alamat `http://localhost:5173` di browser.

---

### 3. Coba di HP (Android / iOS)

Supaya lebih gampang coba fitur foto struk langsung pakai kamera HP:

1. Pastikan laptop/PC dan HP terhubung ke **Wi-Fi yang sama**.
2. Jalankan perintah ini di terminal:
```bash
npm run dev -- --host

```


3. Cek bagian `Network:` di terminal (contoh: `[http://192.168.1.15:5173](http://192.168.1.15:5173)`), lalu ketik alamat tersebut di browser HP.

> **Tips:** Kalau kamera langsung tidak bisa terbuka karena kendala izin HTTP di browser HP, cukup gunakan tombol **Upload / Pilih File** untuk ambil foto dari galeri atau kamera bawaan.

---

### 4. Deploy Online Gratis

Bisa langsung di-hosting ke platform gratis seperti:

* **Vercel / Netlify:** Hubungkan repository GitHub dan atur direktori build sesuai kebutuhan.
* **GitHub Pages:** Upload file build ke branch khusus atau via GitHub Actions.

---

## Fitur-Fitur Utama

* **Scan Struk Otomatis:** Membaca teks pada foto struk langsung di browser menggunakan `Tesseract.js`.
* **Deteksi Data Otomatis:** Berusaha mengenali nama toko, tanggal, total pembayaran, dan kategori belanja secara otomatis.
* **Cek Ulang Data:** Ada tampilan preview foto dan form input sebelum data disimpan, jadi nominal atau nama toko masih bisa diedit manual jika kurang pas.
* **Privasi Aman (Offline-First):** Data transaksi tersimpan di *Local Storage* browser masing-masing, tidak dikirim ke database luar.
* **Tampilan Simpel:** Dibuat responsif dan nyaman digunakan di layar HP maupun laptop.
