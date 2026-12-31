# Contributing to VIUK-Light Official Website

VIUK-Light公式サイトの改善に関心を持ってくれてありがとうございます。このリポジトリは、公式サイトとプロダクトDocumentationを公開する静的サイトです。

## 参加できること

- 誤字、リンク切れ、古い件数や説明の報告
- 読みにくい文章、翻訳、アクセシビリティの改善
- モバイル表示、キーボード操作、画面上の分かりにくさの報告
- プロジェクトページ、技術仕様、安全設計の改善提案
- HTML、CSS、JavaScriptの修正

Issueでは、会話内容、APIキー、アクセストークン、個人情報を投稿しないでください。

## 編集する場所

| 目的 | 主なファイル |
| --- | --- |
| Home・組織ページ | `index.html`、`about.html`、`projects.html`、`principles.html`、`contribute.html`、`contact.html` |
| News・お知らせ | `index.html`（直近8件）、`news.html`（一覧）。日付・見出し・リンク先を両方そろえて更新 |
| Homeの表示 | `style.css` |
| オモイ・プロジェクト・大切にしていること・参加する・お問い合わせの表示 | `organization.css`。`style.css` の後に読み込みます。左に名前、右に説明の2列で組み、カードや色の帯は使いません。オモイだけは、中央の1列の文章です |
| Documentation・法務・稼働状況などの共通表示 | `interior.css` |
| Omoi・Omoi for SeriesのDocumentationの表示 | 共通の配色とレイアウトは `docs-layout.css`、製品ごとの要素は `omoi-docs.css` と `omoi-for-docs.css` |
| 公式ナビゲーション | `site-nav.js`、`site-nav.css`（日本語メニューとモバイル表示） |
| 共通ブランド・PC表示倍率 | `site-brand.css`。1024px以上は全体を85%表示し、スマートフォン・タブレットの倍率は変えません |
| Omoi for Seriesの実画面 | [v3.1の実画面と出典](assets/omoi-for/v3.1/README.md)、[v3の実画面と出典](assets/omoi-for/v3/README.md)。PNGは加工せず、紹介は `omoi-for.css`、Homeは `omoi-for-screens.css` で表示範囲を調整 |
| 質問一覧の案内 | `questions.html`、`questions.css`。各製品サイトにある質問一覧ページへ、相手や場面から案内 |
| Omoi for Seriesの紹介 | `omoi-for.html`、`omoi-for.css`、`omoi-for.js`。カードカバー・シリーズ選択・体験デモ |
| Homeの冒頭 | `home-feature.css`、`home-feature.js`。「？」の切り抜きとカードの奥行き。画面の点滅を防ぐため、動きの速さと色の縁の太さに上限がある。動きを止めた状態やJavaScriptなしでも読める表示を保つ |
| Omoi・Omoi for Seriesの紹介の配色 | `omoi.css`、`omoi-for.css`。端末のダーク設定では、各ファイル末尾の `prefers-color-scheme: dark` で色だけを差し替え |
| 製品紹介・Homeの動き | `site-motion.css`、`site-motion.js`。`data-motion-page`のあるページへ適用 |
| Documentationの検索・モバイルメニュー・補助表示 | `docs.js` |
| Omoi Documentation | `omoi-*.html` |
| Omoi質問カタログ | `tools/sync-omoi-data.py`で公開元main・Beta・公開タグを同期。`assets/omoi/data/versions.json`で版を一覧化し、`versions/<commit>/`に各版のJSONと照合情報を保存 |
| Omoi for Series Documentation | [資料一覧](omoi-for-docs.html)と各ページ。絞り込み・得点計算は `omoi-for-docs.js`、共通の目次検索は `docs.js` |

## ローカル確認

依存関係のインストールは不要です。リポジトリ直下で次を実行します。

```sh
python3 -m http.server 8000
```

`http://127.0.0.1:8000/` を開き、少なくともHome、Projects、変更したDocumentation、モバイル幅を確認してください。

リンク・アンカー・見出し・製品別ナビゲーションは `python3 tools/check-site.py` で確認できます。
質問カタログの全保存版と参照情報は `python3 tools/sync-omoi-data.py --check` で確認できます。過去版の本文・分類・重複は変更せず、元のJSONを保ちます。同期後は、資料の件数・補助情報の集計・操作説明・Newsも同じ公開版へ合わせてください。

JavaScriptを変更した場合は、次も実行します。

```sh
node --check site-nav.js
node --check docs.js
node --check omoi-question-catalog.js
node --check site-motion.js
node --check omoi-for.js
node --check omoi-for-docs.js
```

## 内容の扱い

- Omoiの質問文・detail・質問データは、対応するOmoiリポジトリを正本として扱います。
- Omoi質問データの提案・編集・検証手順は、[`omoi-contributing.html`](omoi-contributing.html)にもまとめています。
- Omoi for Seriesの質問・実装・出典情報は、[Omoi-for-Seriesリポジトリ](https://github.com/VIUK-Light/Omoi-for-Series)を正本として扱います。
- AdultsのDeepに含まれる質問本文・固有の追加質問・露骨な具体例・質問が読める画像は、公式サイトへ転載しません。質問JSONや非表示の埋め込みとして同梱することも避けます。Adults Deepについては、公式サイトでは大人向けという概要、利用前の注意、利用先の案内までを扱います。Liteの実画面は、質問IDと現行のLite / Deep分類を照合したものを使います。
- Newsの日付は公開版への反映日を基本とし、Betaだけの実装日を製品のリリース日として扱いません。過去のお知らせは当時の更新記録です。各項目に案内先を設け、製品の更新には公開コミットなどの一次情報もリンクしてください。
- v3.0.0やv3.1のように使い方が大きく変わる更新は、バージョン履歴を機能別の見出しに分けます。前の版との違い、具体的な操作例、データの引き継ぎや設定の注意点を、その版の資料に沿って書きます。お知らせから実際の画面を使った特集と該当バージョンの履歴へ案内します。小さな修正は、影響する場面と修正内容を簡潔にまとめます。
- 法律、医療、統計、対応環境など更新され得る情報は、公開前に一次情報または正本リポジトリで確認してください。

## Pull Request

変更の目的、対象ページ、確認した画面幅、必要ならスクリーンショットを説明してください。大きな見た目の変更では、色や装飾を増やす前に、情報の優先順位と利用者の導線が改善されているかを確認します。
