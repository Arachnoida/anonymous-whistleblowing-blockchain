# Zero-Knowledge Proof Layer

## Posisi pada MVP

Pada MVP ini, ZKP ditempatkan sebagai conceptual/proof-of-concept layer. Implementasi penuh ZKP membutuhkan circuit, trusted setup atau proving system tertentu, dan integrasi verifikasi yang lebih kompleks.

## Fungsi yang Diusulkan

ZKP dapat digunakan untuk membuktikan beberapa klaim tanpa membuka data mentah, misalnya:

1. Pelapor memiliki tracking code valid tanpa mengirim tracking code plaintext.
2. Pelapor termasuk kategori pihak yang berhak melapor tanpa membuka identitas.
3. Investigator memiliki otorisasi tertentu tanpa membuka credential lengkap.

## Desain Awal

Untuk MVP, sistem memakai `tracking_code_hash` sebagai simulasi privacy-preserving verification sederhana. Pada fase lanjutan, skema ini dapat diganti dengan ZKP circuit.

## Batasan

- Hash verification bukan ZKP penuh.
- ZKP penuh perlu library seperti circom/snarkjs atau proving system lain.
- Implementasi produksi wajib diaudit.
