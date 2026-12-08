# ワールドTV

世界地図から国を選び、その国のライブTVチャンネルを視聴する Expo アプリ。
チャンネル一覧は 64か国・647チャンネル（2026-12-08 時点）。

## 起動

```bash
npm install
npx expo start      # i: iOS シミュレータ / a: Android / w: Web / Expo Go で QR
```

## 構成

- `src/app/index.tsx` — 世界地図（ピンチ拡大・ドラッグ移動・国タップ）＋国一覧検索
- `src/app/country/[country].tsx` — 国のチャンネル一覧（ジャンル絞り込み）
- `src/app/watch/[country]/[channel].tsx` — 再生画面（埋め込みプレイヤー＝常に最新の配信）
- `src/data/channels.json` — スクレイプしたチャンネルデータ
- `src/data/world-map.json` — Natural Earth 50m から生成した国境 SVG パス

## チャンネルデータの更新

```bash
npm run update-channels
```
