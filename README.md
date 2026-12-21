# VIUK-Light

VIUK-Lightは、**法人ではない独立したオープンソース開発組織**です。GitHubに限らず活動し、GitHubはソースコードや開発情報を公開する場の一つです。
現在は、社会や価値観、身近な関係について対話するための**Omoiシリーズ**を中心に開発しています。

[公式サイトを見る](https://viuk-light.org/) · [News](https://viuk-light.org/news.html) · [Projects](https://viuk-light.org/projects.html) · [Principles](https://viuk-light.org/principles.html) · [Contributing](CONTRIBUTING.md) · [GitHub](https://github.com/VIUK-Light)

## Projects

| Project | Status | What it is | Links |
| --- | --- | --- | --- |
| SafeSearch 4 — X-filtering system | **Published** | Microsoft Edge向けのローカルWebフィルタリング拡張機能 | [公式ページ](https://viuk-light.org/x-filtering-system.html) · [Repository](https://github.com/VIUK-Light/X-filtering-system) |
| Omoi | **Active development** | 社会・倫理・価値観・人生について話すための質問カード | [公式ページ](https://viuk-light.org/omoi.html) · [Repository](https://github.com/VIUK-Light/Omoi) |
| Omoi for Series | **v3** | ふたりで遊ぶCouples、家族や友だちと遊ぶUs、大人向けのAdults、ひとりで振り返るSelf-Care | [公式ページ](https://viuk-light.org/omoi-for.html) · [Open](https://omoi-for.viuk-light.org/) |
| Kizuna | **Maintenance** | AIキャラクターとの会話・関係・物語を、利用者のペースで育てるiOS / macOSアプリ。新機能開発は最小限とし、主に重大な不具合やセキュリティ上の問題に対応します。 | [公式ページ](https://viuk-light.org/kizuna.html) · [Repository](https://github.com/VIUK-Light/Kizuna) |

## Principles

公開するプロダクトでは、安全性、透明性、プライバシー、利用者の選択を判断基準にしています。

[判断基準を読む](https://viuk-light.org/principles.html)

## Contribute

コード以外にも、使いにくさの報告、文章や翻訳の改善、質問やデザインへの意見、テストがプロジェクトを前へ進めます。

[参加方法を見る](https://viuk-light.org/contribute.html)

## Development

このリポジトリはVIUK-Light公式サイトの静的ソースです。HTML / CSS / JavaScriptで構成し、GitHub Pagesから公開しています。

主な入口は、`index.html`（Home・直近のお知らせ）、`news.html`（News一覧）、`projects.html`（公開プロジェクト）、`style.css`（Homeの表示）、`interior.css`（組織・製品紹介・Documentationの表示）、`site-nav.js` / `site-nav.css`（日本語ナビゲーションとモバイルメニュー）、`docs.js`（Documentationの補助機能）です。

ローカル確認は、リポジトリ直下で次を実行します。

```sh
python3 -m http.server 8000
```

その後、`http://127.0.0.1:8000/` を開きます。

リンク、ページ内アンカー、見出し階層、Documentationの製品別ナビゲーションは、依存パッケージなしで確認できます。

```sh
python3 tools/check-site.py
python3 tools/sync-omoi-data.py --check
```

## 質問カタログの更新

Omoiの質問JSONは、各版の参照コミットからそのまま同期します。カタログではv3・v2.1・v2.01・v2.0.0・v1.0.0・v0.1.0を切り替えられます。v3はLevel 2・3・4の749問です。

```sh
python3 tools/sync-omoi-data.py --check
```

同梱データの確認には`--check`を使います。`--check`を付けない同期は、質問JSONを取得し、`assets/omoi/data/source.json`、版一覧の`versions.json`、`versions/<commit>/`の保存データ、カタログの参照情報とキャッシュ版を更新します。同じコミットを指すタグは保存データを共有します。既存の版IDに対応するコミットが変わっている場合は、その版への上書きを防ぐために同期を停止します。

`--check`ではネットワークを使わず、全保存版の件数・SHA-256・参照情報と、最新JSONのID・Levelを確認します。過去版に含まれる重複やLevelの不一致は修正せず、当時のデータのまま保存し、`legacy_warnings`に件数を記録します。集計や画面の操作説明、Newsは正本と照合して別途更新してください。

`omoi-question-catalog.html?version=v3`のように選択した版を共有でき、再読み込みやブラウザーの戻る・進むでも版を復元します。v2.01とv2.1は同じコミットの906件です。

Omoi v3の操作と同梱データは、2026年12月3日に開発ブランチBetaの`81f03da`で確認しました。質問JSONは同コミットの3ファイルとSHA-256が一致します。[Omoi v3の参照実装](https://github.com/VIUK-Light/Omoi/tree/81f03da1aff20099242f7587449c59c8a74c2ab4)

Omoi for Seriesの紹介・使い方・画面写真は、[v3のソースと実画面（44bc7d72）](https://github.com/VIUK-Light/Omoi-for-Series/tree/44bc7d72a41a540e50e7962c0120266b7760581c)を参照しています。Usの「なんて答える？」は380問です。ほかのゲームの収録数は[シリーズごとの収録数](omoi-for-levels.html#section-3)を参照してください。

## Contributing

文章、リンク、表示、アクセシビリティ、ドキュメントの改善を歓迎します。詳細は [CONTRIBUTING.md](CONTRIBUTING.md) を参照してください。

## License

Source code is available under the MIT License.

## 公開ステータス

稼働履歴で異常と判定した項目だけを2秒後、さらに5秒後に再確認し、最後の試行の応答時間と判定を記録します。計測から10分を過ぎると現在の状態は未計測です。稼働率は判定できた回数のうち正常だった割合で、サービス単位では各項目の率を平均します。期間内に一度も判定できなかった項目があれば「—」を表示します。公開ページの時刻は日本時間で、障害履歴の日付は初報の掲載日時です。

「現在の対応状況」と「過去の障害」は VIUK-Workspace の公開用 API `/public/incidents` から取得します。監視の自動初報と、管理者が確認して掲載した文章だけが対象です。WebSocket で通知を受けて再取得し、切断中は15秒ごとに再試行します。解決済みの履歴は10件ずつ表示します。

`status.html` の稼働履歴には公開サイト・質問データ・授業と対話の画面やスクリプト・Live の公開 API に対する確認結果だけを掲載します。利用者の回答、部屋、内部ダッシュボード、API の生レスポンスは扱いません。Live の入室や授業進行まで確認するものではありません。

稼働履歴は Omoi（21項目）、Omoi for Series（8項目）の2製品と公式サイト（1項目）に分けて表示します。Omoi for Series を開くと、共通機能と Couples、Us、Adults、Self-Care の内訳を確認できます。製品の稼働率には共通の計測項目を一度ずつ含めます。

VIUK-Workspace の Cloudflare Workers が5分ごとに計測します。公開用の `/public/status` は全30項目について直近の判定・所要時間と、今日を含む最大90日分の稼働履歴を返します。「1日」では日本時間の0時から翌0時までを5分ごとに表示します。カレンダーと前日・翌日ボタンで日付を指定できます。「90日間」で日別の棒を選ぶと、その日の記録を開きます。計測がない時間は稼働率に含めません。ページを開いている間は WebSocket の更新通知で再取得し、5分ごとの再取得とタブ復帰時の再取得も行います。

旧 GitHub Actions の `Public status refresh` は手動実行用です。公開グラフは新しい計測結果を Cloudflare から取得します。

```sh
python3 tools/test-public-status.py
python3 tools/check-public-status.py
```
