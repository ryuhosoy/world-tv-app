# ワールドTV

Mapbox 地球儀から国を選び、その国のライブTVチャンネルを視聴する Expo アプリ。
チャンネル一覧は 64か国・647チャンネル（2026-12-08 時点）。
UI は端末言語に合わせて日本語 / 英語を切り替えます（`expo-localization` + `i18n-js`）。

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
- `src/data/channels.json` — シード用のローカルチャンネルデータ（フォールバックにも使用）
- `src/data/world-map.json` — 国ラベル位置用（SVG 由来の重心）
- `supabase/schema.sql` — Supabase の `channels` テーブル定義

再生は YouTube embed（WebView 内の iframe + Referer 付き）で行います。
チャンネルの `yt`（動画 ID）は **Supabase の `channels` テーブルから国別に取得**します（未設定時はローカル JSON にフォールバック）。

## Supabase セットアップ

1. [Supabase Dashboard](https://supabase.com/dashboard) でプロジェクトを開く
2. **SQL Editor** で `supabase/schema.sql` を実行
3. **Project Settings → API** から URL と Publishable（または anon）key を `.env` に入れる

```bash
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=eyJ...
```

4. シード用に **service_role** key も `.env` に入れる（アプリには入れない）

```bash
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

5. チャンネルデータを投入

```bash
npm run seed-channels
```

6. 開発サーバーを再起動（`npx expo start`）して env を読み直す

## チャンネルデータの更新

ローカル JSON を更新したあと、再シードします。

```bash
npm run update-channels
npm run seed-channels
```
