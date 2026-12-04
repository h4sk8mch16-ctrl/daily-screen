# DAILY SCREEN — 自分用サイト

DAILY SCREENの記事を蓄積・公開するための静的サイトです。ビルドツール不要の素のHTML/CSSだけで作られているので、GitHub Pagesに置くだけでそのまま動きます。

公開先：リポジトリ `daily-screen`（https://github.com/h4sk8mch16-ctrl/daily-screen）
公開URL：https://h4sk8mch16-ctrl.github.io/daily-screen/

## 構成（日別ページ方式）

毎朝の配信は、その日のニュースまとめと特集を1つの「号」ページにまとめて収録します。

```
daily-screen-site/
├── index.html                  トップページ（日別アーカイブ＋特集バックナンバー）
├── style.css                   全ページ共通スタイル
├── issues/
│   └── 2026-11-17.html         その日の「号」ページ（表紙→ニュース→特集）
├── articles/                   特集単体のバックナンバー
│   ├── illo.html               特集サンプル：illo（2026-11-17）
│   └── goo-choki-par.html      特集・創刊号：GOO CHOKI PAR（2026-11-17号にも収録）
└── assets/                     表紙・記事で使う画像（相対パスで参照）
```

### 号ページ（issues/YYYY-MM-DD.html）の中身の順序

1. その日の表紙画像（冒頭に大きく表示）＋表紙のデザインのポイント
2. 「ニュース」セクション：今日のハイライト＋各記事（見出し／出典／要約／元記事URLリンク）
3. 「特集」セクション：特集の全文。順序は新構成ルールで、**ヘッダー画像 → タイトル → リード → 勉強ポイント → 本文（作品画像を該当箇所に組み込み、キャプション付き） → 出典**。「勉強ポイント」は締めではなくリード直下に置く。

## 毎朝の号ページ追加フロー

1. 前日の号ページ（`issues/` 内の最新ファイル）をコピーして `issues/YYYY-MM-DD.html` を作り、中身（表紙・ニュース・特集）を差し替える。
2. その日の表紙画像と特集の作品画像は `assets/` に入れ、HTMLからは `../assets/ファイル名` の相対パスで参照する。
3. `index.html` の「日別アーカイブ」に、新しい号のカードを先頭に追加する（表紙サムネイル・日付・ニュース見出し数本・特集タイトル）。
4. 変更ファイル一式をGitHubへアップロード（コミット）すれば、数分でサイトへ反映される。配信チャットには、表紙画像と号ページのURLが届く運用。

## PWA対応（2026-12-04 実装）

サイトはPWA（Progressive Web App）対応済み。スマホ・PCのブラウザから「アプリとしてインストール」でき、スタンドアロン表示・オフライン閲覧（取得済みの号）が可能。

PWA関連ファイル（**毎朝の更新で上書き・削除しないこと**。号ページの追加や index.html の更新とは別に存在する）：

```
├── manifest.json        Web App Manifest（名前・アイコン・表示モード）
├── sw.js                Service Worker（HTMLは network-first で常に最新、取得済みページはオフライン閲覧可）
├── pwa.js               SW登録スクリプト（全ページの </body> 直前で読み込み）
├── offline.html         未取得ページをオフラインで開いたときの案内ページ
├── icon-192.png / icon-512.png / icon-maskable-512.png / apple-touch-icon.png / favicon-32.png
```

- 全ページ（index / issues / articles）の `<head>` に manifest・theme-color・apple-touch-icon 等のタグが入っている。号ページは前日のページをコピーして作る運用なので、タグは自動で引き継がれる。万一タグが無いページを作った場合は、既存ページの `<head>` 末尾と `</body>` 直前（pwa.js の script タグ）を揃えること
- キャッシュ方針：HTMLは network-first（オンライン時は常に最新号が表示され、古いキャッシュで新着が見えない問題を回避）。CSS・画像はキャッシュ優先＋裏更新。sw.js を変更したら中の `VERSION` を上げること
- プッシュ通知は未実装：GitHub Pages は静的ホスティングで、通知送信サーバーが置けないため。導入する場合は外部サービス（要相談）

## GitHub Pagesの公開設定（設定済み）

- リポジトリの **Settings → Pages** で、Source「Deploy from a branch」、Branch `main` / `(root)` を選択済み。
- 公開URLは `https://ユーザー名.github.io/リポジトリ名/` の形式（このサイトは https://h4sk8mch16-ctrl.github.io/daily-screen/ ）。

## デザインについて

亀倉雄策の日本モダニズム（平色・余白・限定色＝クリーム地／朱／黒／金、強いタイポグラフィ）を基調に、安田昂弘のミニマルな情報整理（グリッド感）を重ねたスタイルです。本文幅は最大700px、スマホでも読みやすいレスポンシブ対応です。
