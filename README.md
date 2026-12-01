# Kurir Komet

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/berkahmuse/arcade-game-berkahmuse/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/berkahmuse/arcade-game-berkahmuse/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

**Kurir Komet** — game arcade orisinal: kamu pilot roket kurir di sabuk
asteroid. Kumpulkan paket bercahaya (★), antar ke beacon (⌂) untuk poin
besar, dan jangan sampai menabrak asteroid. Tiga nyawa, gelombang yang
makin cepat, denyut (pulse) untuk menghancurkan asteroid di dekatmu, dan
bonus "TIPIS!" kalau kamu lolos nyaris menabrak.

## Cara main

- **Gerak:** WASD / tombol panah / mouse
- **Denyut (hancurkan asteroid dekat):** SPASI / klik
- **Mulai:** SPASI — **Main lagi:** R setelah game over

## Aturan skor

- Paket: +25 × kombo (kombo naik kalau ambil paket berurutan)
- Antar paket ke beacon: +150 per paket × gelombang
- Selesaikan kuota antar satu gelombang: bonus +500, gelombang naik
- Nyaris menabrak asteroid ("TIPIS!"): +10
- Hancurkan asteroid dengan denyut: +15 per asteroid

## Jalankan lokal

```sh
node serve.ts
# buka http://localhost:8092
```

Game ini file statis murni: tanpa build step, tanpa network request, tanpa
library eksternal. Semua kode di `game/src/` ditulis untuk kompetisi ini.

## Entri make.fun

Kompetisi: [Make the best arcade game](https://make.fun/c/best-arcade-game-20261201-2000)
(`best-arcade-game-20261201-2000`). `main.ts` menyalin `game/` dan
`screenshots/` ke `/output` dan menulis `dossier.json` dengan library
`vendor/makefun-game.ts` dari kit.

## Lisensi

MIT — lihat [LICENSE](LICENSE).
