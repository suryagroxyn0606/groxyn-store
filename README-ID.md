# GROXYN Store — Panduan instalasi (Bahasa Indonesia)

Website ini dibuat mengikuti referensi GROXYN: tampilan hitam, aksen kuning/ungu, kategori produk, keranjang, dan dashboard admin.

## Cara kerjanya

- **GitHub Pages**: menampilkan website publik.
- **Supabase**: menyimpan katalog produk dan menangani login admin.
- **Admin**: tambah, edit, dan hapus produk dari browser. Perubahan langsung terlihat oleh pengunjung setelah refresh.
- **Keranjang**: tersimpan di browser pengunjung (localStorage), bukan keranjang checkout/pemesanan bersama.

> GitHub Pages hanya hosting file statis. Karena itu login admin dan database harus memakai layanan backend. Supabase dipakai agar tidak perlu menjalankan server sendiri.

## Setup satu kali

### 1. Buat database Supabase
1. Buka https://supabase.com/ lalu buat project baru.
2. Buka **Project Settings → API** (atau Connect).
3. Salin **Project URL** dan **anon/public/publishable key**. Jangan salin `service_role` atau `secret key`.
4. Buka **SQL Editor → New query**.
5. Buka file `supabase-setup.sql`, salin seluruh isinya ke SQL Editor, lalu klik **Run**.

### 2. Buat akun admin
1. Di Supabase buka **Authentication → Users → Add user**.
2. Buat email dan password admin. Simpan password di password manager.
3. Salin UUID user yang baru dibuat.
4. Kembali ke **SQL Editor**, jalankan perintah berikut dengan UUID tadi:

```sql
insert into public.admin_users (user_id)
values ('GANTI_DENGAN_UUID_USER_ADMIN');
```

Jangan membagikan akun admin. Pendaftaran publik tidak disediakan.

### 3. Sambungkan website ke Supabase
1. Buka `config.js`.
2. Ganti `PASTE_SUPABASE_PROJECT_URL` dengan Project URL.
3. Ganti `PASTE_SUPABASE_ANON_OR_PUBLISHABLE_KEY` dengan anon/public/publishable key.
4. Simpan file.

Key publik memang dipakai di frontend. Keamanan tulis/baca data dijaga oleh RLS di SQL. **Jangan pernah menaruh service_role/secret key di website atau GitHub.**

### 4. Upload ke GitHub
1. Buat repository baru di GitHub, misalnya `groxyn-store`.
2. Upload semua file dan folder dari ZIP ini ke root repository (jangan upload ZIP-nya saja).
3. Buka repository **Settings → Pages**.
4. Di **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/ (root)`, lalu **Save**.
6. Tunggu proses selesai. Website akan tersedia di `https://USERNAME.github.io/NAMA-REPO/`.

### 5. Kelola toko
- Website publik: alamat GitHub Pages di atas.
- Admin: tambahkan `/admin.html` di belakang alamat website.
- Login dengan email/password admin dari langkah 2.
- Isi formulir untuk menambah produk, atau tekan Edit/Hapus di daftar produk.
- Gunakan URL gambar langsung (https://...) dan URL download yang bisa diakses pengunjung.

## Catatan penting
- Untuk produk dengan kategori lain, pilih kategori yang tersedia: FLP, FLM, Tools, Plugins, Samples.
- Link gambar harus direct image URL. Untuk file download, gunakan link publik dari penyimpanan yang Anda gunakan.
- Keranjang versi awal hanya menyimpan pilihan produk pada browser masing-masing pengunjung. Belum ada checkout, pembayaran, atau pencatatan pesanan.
- Jika ingin upload gambar langsung dari dashboard, perlu mengaktifkan Supabase Storage dan menambahkan fitur upload; versi awal memakai URL gambar supaya setup lebih simpel.
- Jangan gunakan GitHub Personal Access Token di halaman website. Token yang ditaruh di frontend dapat dicuri pengunjung.
