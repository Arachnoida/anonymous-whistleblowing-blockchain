# Catatan Integrasi Tor Onion Service

Untuk MVP, Tor digunakan sebagai anonymity layer pada level akses pengguna. Pelapor dapat menggunakan Tor Browser untuk mengakses portal.

Untuk fase lanjutan, backend/frontend dapat disajikan sebagai onion service.

## Contoh Konfigurasi Konseptual

Pada Linux/WSL server:

```text
HiddenServiceDir /var/lib/tor/wbs-onion/
HiddenServicePort 80 127.0.0.1:5173
HiddenServicePort 8000 127.0.0.1:8000
```

Lalu restart Tor:

```bash
sudo systemctl restart tor
```

Hostname onion akan tersedia di:

```bash
sudo cat /var/lib/tor/wbs-onion/hostname
```

## Catatan Keamanan

- Jangan menyimpan IP address pelapor.
- Jangan memasang third-party analytics.
- Jangan memuat resource eksternal yang bisa melacak pengguna.
- Gunakan onion service untuk frontend dan backend jika sistem diarahkan ke privacy-first deployment.
