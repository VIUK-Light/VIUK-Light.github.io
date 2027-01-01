# VIUK-Light

VIUK-Lightは、**法人ではない独立したオープンソースの開発プロジェクト**です。GitHubに限らず活動し、GitHubはソースコードや開発情報を公開する場の一つです。
現在は、社会や価値観、身近な関係について対話するための**Omoiシリーズ**を中心に開発しています。

[公式サイトを見る](https://viuk-light.org/) · [News](https://viuk-light.org/news.html) · [Projects](https://viuk-light.org/projects.html) · [Contact](https://viuk-light.org/contact.html) · [Contributing](CONTRIBUTING.md) · [GitHub](https://github.com/VIUK-Light)

## Projects

| Project | Status | What it is | Links |
| --- | --- | --- | --- |
| Omoi | **v3.1** | 社会・倫理・価値観・人生について話すための質問カード。小学校低学年向けのOmoi Kidsと授業向けのOmoi Schoolも利用できます。 | [公式ページ](https://viuk-light.org/omoi.html) · [紹介動画](https://viuk-light.org/omoi.html#intro-video) · [Repository](https://github.com/VIUK-Light/Omoi) |
| Omoi for Series | **v3.1** | ふたりで遊ぶCouples、家族や友だちと遊ぶUs、大人向けのAdults、ひとりで振り返るSelf-Care、中高生が身近な社会問題を考えるTeens | [公式ページ](https://viuk-light.org/omoi-for.html) · [紹介動画](https://viuk-light.org/omoi-for.html#intro-video) · [Open](https://omoi-for.viuk-light.org/) |

## Principles

公開するプロダクトでは、安全性、透明性、プライバシー、利用者の選択を判断基準にしています。

[お問い合わせ](https://viuk-light.org/contact.html)

## Contribute

コード以外にも、使いにくさの報告、文章や翻訳の改善、質問やデザインへの意見、テストがプロジェクトを前へ進めます。

[参加方法を見る](https://viuk-light.org/contribute.html)

## Development

公式サイトはHTML / CSS / JavaScriptで構成し、GitHub Pagesから公開しています。お問い合わせフォームの送信処理はCloudflare Workersで動作します。

主な入口は、`index.html`（Home・直近のお知らせ）、`news.html`（News一覧）、`projects.html`（公開プロジェクト）、`style.css`（Homeの表示）、`organization.css`（オモイ・プロジェクト・大切にしていること・参加する・お問い合わせの表示）、`interior.css`（Documentation・法務・稼働状況などの共通表示）、`docs-layout.css`（両製品の資料に共通のレイアウト）、`omoi-docs.css`・`omoi-for-docs.css`（各製品の資料に固有の表示）、`site-nav.js` / `site-nav.css`（日本語ナビゲーションとモバイルメニュー）、`docs.js`（Documentationの補助機能）です。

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

## お問い合わせと利用報告

`contact.html` では一般のお問い合わせ、`contact.html?type=report#form` では学校・団体の利用報告を受け付けます。報告は非公開です。導入実績はOmoi（Omoi School、Omoi Kidsを含む）のみが対象です。「掲載の相談　連絡可」の場合だけ掲載について連絡し、紹介文と掲載名（匿名を含む）への許可をメールで確認してから、`projects.html#adoption` に許可済みの内容を追加します。報告メールや連絡先はリポジトリやIssueに載せません。

送信処理は `worker/contact.mjs` をモジュール形式で Worker `viuk-light-contact` に個別にデプロイします。GitHub Pagesへの反映だけではWorkerは更新されません。

- Turnstileは `viuk-light.org` で使い、公開サイトキーはフォームの `data-sitekey`、秘密鍵はWorkerのシークレット `TURNSTILE_SECRET` に設定します。
- `MAIL` は送信先を1件に制限する `send_email` バインディングです。宛先には `contact@viuk-light.org` の確認済み転送先を使い、同じ値をシークレット `CONTACT_TO` に設定します。転送先の変更時は両方を更新してください。
- `LIMITER` は専用の名前空間を持つRate Limitingバインディングで、IPアドレスごとに60秒に5回を上限とします。
- Workspace の受付記録を有効にするには、Worker `viuk-light-dashboard` の `ProductIntake` エントリーポイントを `PRODUCT_INTAKE` の名前で Service Binding に追加します。送信成功後にランダムな受付番号と定型の分類だけを送ります。受付番号は原文のメールにも入ります。メール本文、返信先、相談の希望、IP アドレス、認証情報は渡しません。
- 追加の任意項目に対応する Worker を先に反映します。プライバシーポリシーの公開と Workspace 側の受信準備を確認してから連携を有効にします。未設定のときはメールのみが届きます。連携失敗時でもメールは再送しません。

ローカル環境は入力画面の確認用です。以下のテストは外部の認証とメール送信を模擬します。

```sh
node --test tools/test-contact.mjs
npm run test:e2e -- e2e/contact.spec.js
```

## 質問カタログの更新

Omoiの質問JSONは、各版の参照コミットからそのまま同期します。カタログではv3.1（本体のv3.1ブランチ）、公開タグ（v3.0.3〜v0.1.0）、以前に同期したBetaとmainの保存版を切り替えられます。次の版に移るときは`tools/sync-omoi-data.py`の`CURRENT_BRANCH`と`CURRENT_ID`を変更します。v3.1の原本はLevel 2が351問、Level 3が301問、Level 4が368問の計1,020問です。

```sh
python3 tools/sync-omoi-data.py --check
```

同梱データの確認には`--check`を使います。`--check`を付けない同期は、質問JSONを取得し、`assets/omoi/data/source.json`、版一覧の`versions.json`、`versions/<commit>/`の保存データ、カタログの参照情報とキャッシュ版を更新します。同じコミットを指すタグは保存データを共有します。既存の版IDに対応するコミットが変わっている場合は、その版への上書きを防ぐために同期を停止します。

`--check`ではネットワークを使わず、全保存版の件数・SHA-256・参照情報と、最新JSONのID・Levelを確認します。過去版に含まれる重複やLevelの不一致は修正せず、当時のデータのまま保存し、`legacy_warnings`に件数を記録します。集計や画面の操作説明、Newsは正本と照合して別途更新してください。

`omoi-question-catalog.html?version=v3.0.3`のように選択した版を共有でき、再読み込みやブラウザーの戻る・進むでも版を復元します。v2.01とv2.1は同じコミットの906件です。

## Omoiシリーズの資料

[Omoi v3.1の紹介ページ](omoi.html)では、災害とSNS、介護と仕事、教育費、顔認証、地域の予算をめぐる8問を試せます。[90秒の紹介動画](omoi.html#intro-video)では、災害時の救助要請を広めるかどうかを、現地に家族がいる立場からも考えます。24秒からは[Omoi Kids](omoi.html#kids)と[Omoi Kids for school](omoi.html#kids-school)で「町のお金」の同じカードを親子と教室で使う様子を、1分04秒からは[Omoi School](omoi.html#student)で大学の授業料の無償化について話し合う授業を紹介します。子どもや学校向けの3つの章には、ペンギンと猫が登場する短編アニメが1本ずつあります。[Omoi Schoolの45秒版](omoi.html#student)では、先生のPCでの問いの選択から、生徒のタブレットでの入力、教室での回答の共有までを見られます。[動画と質問の出典、公開手順](assets/omoi/v3.1/README.md)も参照してください。

[Omoiの資料](omoi-docs.html)は2026年12月31日に[Omoi v3.1（7628bbf）](https://github.com/VIUK-Light/Omoi/tree/7628bbf13a04b7706308428e6517ab6118de62a3)と照合しました。[Omoi Kidsの使い方と全18枚](omoi-kids-guide.html)、[授業の準備と共有](omoi-school-guide.html#lesson-share)、[参加者が見られる回答](omoi-live.html#audience)、[質問を報告する手順](omoi-contributing.html#section-2)、[バージョン履歴](omoi-version-history.html)を案内しています。質問の文面と補助はv3.0.3・v3.0.2と同じで、v3.1ではLevel 3・4の一部のラベルが変わりました。[Workspaceで承認した公開差分](omoi-data.html#workspace)は別に管理されます。

[Omoi for Seriesの資料](omoi-for-docs.html)は2026年12月31日に[Omoi for Series v3.1](https://github.com/VIUK-Light/Omoi-for-Series/tree/7f6f61ad8c5d3c3715aa2d5ea9a3963b10f5b151)と照合しました。[Teensで考える6つのテーマ](omoi-for-teens.html#stories)、[Usの5つのゲーム](omoi-for-us-guide.html)、[カードの印刷とPDF保存](omoi-for-print.html)、[Omoi Liveの招待と再接続](omoi-for-live.html)、[収録数と出典](omoi-for-data.html)を掲載しています。[バージョン履歴](omoi-for-version-history.html)では、3カテゴリーだった最後の版 [v1.00](https://github.com/VIUK-Light/Omoi-for-Series/tree/v1.00) から [v3.0.3](https://github.com/VIUK-Light/Omoi-for-Series/releases/tag/v3.0.3) までの変更点を紹介しています。[質問集の絞り込み](omoi-for-question-catalog.html)と[Usの得点計算](omoi-for-us-guide.html#score)は `omoi-for-docs.js` で処理します。JavaScriptが無効でも一覧と計算例を読めます。

## Contributing

文章、リンク、表示、アクセシビリティ、ドキュメントの改善を歓迎します。詳細は [CONTRIBUTING.md](CONTRIBUTING.md) を参照してください。

## License

Source code is available under the MIT License.

## 公開ステータス

稼働履歴で異常と判定した項目だけを2秒後、さらに5秒後に再確認し、最後の試行の応答時間と判定を記録します。計測から10分を過ぎると現在の状態は未計測です。稼働率は判定できた回数のうち正常だった割合で、サービス単位では各項目の率を平均します。期間内に一度も判定できなかった項目があれば「—」を表示します。公開ページの時刻は日本時間で、障害履歴の日付は初報の掲載日時です。

「現在の対応状況」と「過去の障害」は VIUK-Workspace の公開用 API `/public/incidents` から取得します。監視の自動初報と、管理者が確認して掲載した文章だけが対象です。WebSocket で通知を受けて再取得し、切断中は15秒ごとに再試行します。解決済みの履歴は10件ずつ表示します。

`status.html` の稼働履歴には公開サイト・質問データ・授業と対話の画面やスクリプト・Live の公開 API に対する確認結果だけを掲載します。利用者の回答、部屋、内部ダッシュボード、API の生レスポンスは扱いません。Live の入室や授業進行まで確認するものではありません。

稼働履歴は Omoi（最大33項目）、Omoi for Series（最大9項目）、公式サイト（1項目）に分けて表示します。製品の稼働率には共通の計測項目を一度ずつ含めます。v3.1 の追加項目は最初の計測から表示します。追加前の履歴は当時の対象だけで集計します。

- Omoi は日本時間の2027年1月1日0時から Kids と School の入口、Kids のカードと授業画面を確認します。
- 教師向けダッシュボードで新しい授業準備の配信を確認すると、テンプレート、編集、端末への保存、共有、Kids の準備に必要な画面とスクリプトも対象になります。共有先への接続は Omoi Live の `GET /api/health/lessons` で別に確認します。実際の授業セットの作成や読み取り、QR コードの生成は行いません。
- Omoi for Series は公開情報で Teens の掲載を確認するとトップページと物語データの配信を確認します。Live の仕様番号は公開中の `shared/live-spec.mjs` と設定 API を照合します。

VIUK-Workspace の Cloudflare Workers が5分ごとに計測します。公開用の `/public/status` は最大43項目について直近の判定・所要時間と、今日を含む最大90日分の稼働履歴を返します。「1日」では日本時間の0時から翌0時までを5分ごとに表示します。カレンダーと前日・翌日ボタンで日付を指定できます。「90日間」で日別の棒を選ぶと、その日の記録を開きます。計測がない時間は稼働率に含めません。ページを開いている間は WebSocket の更新通知で再取得し、5分ごとの再取得とタブ復帰時の再取得も行います。

旧 GitHub Actions の `Public status refresh` は手動実行用です。Omoi for Series の Live 設定は、[配信中の通信仕様](https://omoi-for.viuk-light.org/shared/live-spec.mjs) の `LIVE_PROTOCOL` と API の `liveProtocol` の一致、および `turnstileEnabled` が `true` であることを確認します。公開グラフは新しい計測結果を Cloudflare から取得します。

```sh
python3 tools/test-public-status.py
python3 tools/check-public-status.py
```
