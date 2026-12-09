# ワールドTV

Mapbox 地球儀から国を選び、その国のライブTVチャンネルを視聴する Expo アプリ。
チャンネル一覧は 64か国・647チャンネル（2026-12-08 時点）。

## セットアップ（Mapbox）

ネイティブの Mapbox SDK が必要なため **Expo Go では動きません**。開発ビルドが必要です。

1. [Mapbox](https://console.mapbox.com/account/access-tokens/) でトークンを用意
   - Public token（`pk.`）: 地図表示用
   - Secret token（`sk.`）: `Downloads:Read` 権限付き（SDK ダウンロード用）
2. `.env.example` をコピーして `.env` を作成し、トークンを入れる

```bash
cp .env.example .env
```

3. 依存関係インストール後、ネイティブを生成して実機／シミュレータで起動

```bash
npm install
npx expo prebuild --clean
npx expo run:ios
# または
npx expo run:android
```

Web では従来の SVG 地図フォールバック（`world-map.web.tsx`）が使われます。

## 起動（Web のみ）

```bash
npm install
npx expo start --web
```

## 構成

- `src/app/index.tsx` — Mapbox 地球儀＋国一覧検索
- `src/app/country/[country].tsx` — 国のチャンネル一覧（ジャンル絞り込み）
- `src/app/watch/[country]/[channel].tsx` — 再生画面（YouTube embed）
- `src/components/world-map.tsx` — Mapbox globe（ネイティブ）
- `src/components/world-map.web.tsx` — SVG 地図（Web）
- `src/data/channels.json` — チャンネルデータ（`yt` = YouTube 動画 ID）
- `src/data/world-map.json` — 国ラベル位置用（SVG 由来の重心）

再生は YouTube embed（WebView 内の iframe + Referer 付き）で行います。実行時に外部カタログサイトへ依存しません。
ライブ配信の動画 ID は変わることがあるため、再生できない場合は `channels.json` の更新が必要です。

## チャンネルデータの更新

```bash
npm run update-channels
```

※ 更新スクリプトはカタログ同期用に外部サイトを参照します。アプリ本体の再生には使われません。
