# Omoi v3.1 の紹介ページと動画

[製品紹介](../../../omoi.html)に4本の紹介動画を掲載します。ホームとプロジェクト一覧からは一般向けの動画に直接移動できます。各動画は個別に再生し、再生が終わるとそのまま停止します。

| 動画 | 長さ | ページ内のリンク | 紹介する操作 |
| --- | --- | --- | --- |
| [Omoi](omoi-v3.1.mp4) | 30秒 | [一般向け](../../../omoi.html#intro-video) | 「まずはお試し」で「話を深める」を開く |
| [Omoi Kids 登場](omoi-kids-v3.1.mp4) | 32秒 | [子どもと一緒に](../../../omoi.html#kids) | 「公園のルール」を選んで、別の考えを読む |
| [Omoi School](omoi-school-v3.1.mp4) | 27秒 | [授業の準備](../../../omoi.html#student) | 先生がOmoi Live schoolで授業に使う1問を選ぶ |
| [Omoi Kids for school](omoi-kids-for-school-v3.1.mp4) | 29秒 | [低学年の教室](../../../omoi.html#kids-school) | 「町のお金」を投影し、考えを出し合って振り返る |

## 素材と出典

[Omoi v3.1 の c19bcdc](https://github.com/VIUK-Light/Omoi/tree/c19bcdc1600479c2beb4f80996789618d244899c) を参照しました。

- すべてのPNGは本体の [資料/screenshots/v3.1](https://github.com/VIUK-Light/Omoi/tree/c19bcdc1600479c2beb4f80996789618d244899c/資料/screenshots/v3.1) から同じ名前で複製しています。動画には上記の本体をローカルで開いて撮影した各操作の画面を使い、クリックの位置と、読む箇所を拡大して示しています。初回ガイドは省いています。
- 「まずはお試し」の質問と追加の問いは本体の [trial.html](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/画面/対話/trial.html) にある bridge-032、bridge-010、bridge-029 の順です。既存の質問文は VIUK-Light の [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) によります。Omoi Liveの対話は `levels-live.png` に表示された回答例です。
- 紹介文の「1,000を超える質問」は本体ホームの表記です。通常版の原本は `データ/質問/level2.json` 〜 `level4.json` です。質問データベースの「すべて」にはKidsの18枚も含まれます。「公園のルール」の文は `kids/cards.js` を参照し、画面は `kids-question.png` を使っています。
- 本体の権利表示は [LICENSE](LICENSE) と [NOTICE](NOTICE) に収録しています。
- ページの開始ボタンの下と各動画の最後に「Omoi は無償で提供しています。」「アカウント登録は不要です。」と表示します。終了画面のURLは各サービスの入口です。
- 動画は1920×1080、30fps、H.264 / AACのMP4です。音声はクリックに合わせた短い操作音のみです。各動画の内容はプレーヤーの下で読めます。
- 各動画のポスターは実画面から切り出しています。一般向けの `poster.webp` はSNSでも使います。

## 公開時の確認

1. [本体の公開手順](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/omoi-live/README.md) に合わせ、Omoi LiveのWorkerをフロントより先に更新します。
2. Omoi本体のv3.1を公開するタイミングで、公式サイトのv3.1も公開ブランチへ反映します。動画とポスターはこのページと同じ配信元に含まれ、動画サービスへのアップロードは不要です。
3. 製品紹介の3問と4本それぞれの再生・停止、リンク先の `/kids/`、`/school/`、`/school/kids/` を確認します。Newsに掲載する場合は実際の公開日と公開コミットを使います。
