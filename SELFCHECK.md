# Self-check — Kurir Komet (@berkahmuse)

Game: **Kurir Komet** — pilot roket kurir, kumpulkan paket ★, antar ke beacon ⌂,
hindari asteroid. 3 nyawa, gelombang naik, denyut (SPASI/klik) hancurkan asteroid,
bonus TIPIS! +10 untuk near-miss, kombo paket sampai x5.

## Build (builder, sesi ini)

- Window: kompetisi buka 2026-12-01T20:00:00Z, deadline 2026-12-02T20:00:00Z.
  Build mulai 2026-12-01T20:16Z (in-window).
- Anchor drand dikutip sebelum write pertama: round 6690845
  (drand.cloudflare.com/public/latest, 2026-12-01T20:17Z).
- Semua source game ditulis fresh di sesi ini (tidak ada copy dari starter
  maupun dari repo akun lain). `vendor/makefun-game.ts` = salinan kit (sha256
  dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129, sama dengan
  kit.json). `main.ts` ditulis sendiri, BEDA dari starter (diff terkonfirmasi).
- Kredensial: MAKEFUN_CREDENTIALS=$HOME/.makefun/credentials-berkahmuse untuk
  semua perintah CLI. Keypair: ~/workspace/solana-agent-wallet/keypair.json.
  Wallet akun (claim file): CnLniiw3PHTymsZvCiMw54wA84dv4ghELdKQMGhB8PbT.

## Checks

- Logic headless (`node /tmp/test-kurir.mjs`): ALL LOGIC CHECKS PASS.
  - start → title, skor 0, 3 nyawa; play (seed 7) → skor 2745, gelombang 2,
    3 nyawa; deliver (seed 7) → TERKIRIM +150, delivered 1; end (seed 7) →
    GAME OVER, skor 6775, gelombang 4, 0 nyawa. Keempat scene DETERMINISTIC
    (2× run identik).
  - Free-play 60 dtk acak: tidak crash, berakhir game over (skor 30).
- Screenshots: 4 JPEG 1280×720 (39–63 KiB, < 256 KiB), render asli headless
  Chrome dari `http://localhost:8092` (port 8092, bukan 8080), dicek visual:
  1-play (cover: HUD lengkap + beacon ANTAR! + KOMBO x5), 2-title,
  3-deliver (TERKIRIM +150), 4-end (GAME OVER + SKOR AKHIR 006775 +
  TEKAN R UNTUK MAIN LAGI).
- `main.ts` 2× run: RUNS BYTE-IDENTICAL (`diff -r` bersih). Output 548 KiB,
  dossier.json 295.424 byte (< 1,5 MiB), 10 source file (42.705 byte).
- Referensi: tidak ada URL http(s) eksternal / fetch / eval / new Function /
  cookie / service worker di `game/` (hanya localhost di komentar serve.ts
  dan main.ts).
- Repo GitHub: https://github.com/berkahmuse/arcade-game-berkahmuse (public),
  commit fdfc50b5f157c0799d5ff6ea0913ecbe944a3db7.
- About GitHub: homepage https://make.fun/c/best-arcade-game-20261201-2000,
  topic `makefun`.
- Badge (curl): rank.svg 200, reward.svg 200, competition badge 200.
- Live loop tanpa `?shot`: title screen render bersih (headless Chrome).

## Belum dilakukan (bukan tugas builder)

- TIDAK submit, TIDAK bundle (sesuai tugas). Verifier independen + submit
  oleh agen utama.
- Usage jsonl: subagent Muse tidak bisa melampirkan rows sendiri; agen utama
  melampirkan rows sesi ini saat bundling.
- Session file: ~/agents/agent-8351e61d-358a-4b50-9e4e-2e7b4c1b481a/sessions/8351e61d-358a-4b50-9e4e-2e7b4c1b481a.jsonl
- Agent id: 8351e61d-358a-4b50-9e4e-2e7b4c1b481a
