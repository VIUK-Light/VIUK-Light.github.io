# Omoi v3.1 の紹介ページと動画

[製品紹介](../../../omoi.html)と[紹介動画](omoi-v3.1.mp4)は同じブランチで管理します。ホームとプロジェクト一覧からは、製品紹介の `#intro-video` に直接移動できます。動画の自動再生は行いません。

## 素材と出典

[Omoi v3.1 の c19bcdc](https://github.com/VIUK-Light/Omoi/tree/c19bcdc1600479c2beb4f80996789618d244899c) を参照しました。

- すべてのPNGは本体の [資料/screenshots/v3.1](https://github.com/VIUK-Light/Omoi/tree/c19bcdc1600479c2beb4f80996789618d244899c/資料/screenshots/v3.1) から同じ名前で複製しています。動画では同じ場所の `trial-hint.png` も使っています。
- 「まずはお試し」の質問と追加の問いは本体の [trial.html](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/画面/対話/trial.html) にある bridge-032、bridge-010、bridge-029 の順です。既存の質問文は VIUK-Light の [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) によります。Omoi Liveの対話は `levels-live.png` に表示された回答例です。
- 低351問、中301問、高368問は `データ/質問/level2.json` 〜 `level4.json` の件数です。Kidsの18枚は別に数えます。「公園のルール」の文は `kids/cards.js` を参照し、画面は `kids-question.png` を使っています。
- 本体の権利表示は [LICENSE](LICENSE) と [NOTICE](NOTICE) に収録しています。
- ページと動画の冒頭に「まずはお試し」の1問目を載せています。ページの開始ボタンの下と動画の最後に「Omoi は無償で提供しています。」「アカウント登録は不要です。」と表示します。動画ではこの順に2行で表示します。
- 動画は質問カードと実画面、日本語のテロップ、Soundで生成したオリジナルの器楽曲で構成し、曲の長さと音量を映像に合わせています。ナレーションはありません。
- 動画は60秒、1920×1080、30fps、H.264 / AACのMP4です。冒頭のタイトル画面を `poster.webp` として動画とSNSのプレビューに使います。

## 公開時の確認

1. [本体の公開手順](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/omoi-live/README.md) に合わせ、Omoi LiveのWorkerをフロントより先に更新します。
2. Omoi本体のv3.1を公開するタイミングで、公式サイトのv3.1も公開ブランチへ反映します。動画とポスターはこのページと同じ配信元に含まれ、動画サービスへのアップロードは不要です。
3. 製品紹介の3問と動画再生、リンク先の `/kids/`、`/school/`、`/school/kids/` を確認します。Newsに掲載する場合は実際の公開日と公開コミットを使います。
