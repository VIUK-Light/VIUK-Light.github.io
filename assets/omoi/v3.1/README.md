# Omoi v3.1 の紹介ページと動画

[製品紹介](../../../omoi.html)に、青いペンギンとオレンジの猫が登場する短編アニメを4本掲載します。ホームとプロジェクト一覧からは一般向けの動画に直接移動できます。各動画は個別に再生し、再生が終わるとそのまま停止します。

| 動画 | 長さ | ページ内のリンク | 二人が話すこと |
| --- | --- | --- | --- |
| [Omoi](omoi-v3.1.mp4) | 30秒 | [一般向け](../../../omoi.html#intro-video) | 友達が遅刻。何分まで待つ？ |
| [Omoi Kids 登場](omoi-kids-v3.1.mp4) | 32秒 | [子どもと一緒に](../../../omoi.html#kids) | 「公園では走らない」というルールを作る？ |
| [Omoi School](omoi-school-v3.1.mp4) | 27秒 | [授業の準備](../../../omoi.html#student) | 自習中に動画を見ている友達に、いつ声をかける？ |
| [Omoi Kids for school](omoi-kids-for-school-v3.1.mp4) | 29秒 | [低学年の教室](../../../omoi.html#kids-school) | 水のみ場とベンチ。どちらを作るか、どう決める？ |

## 動画の問いと出典

[Omoi v3.1 の c19bcdc](https://github.com/VIUK-Light/Omoi/tree/c19bcdc1600479c2beb4f80996789618d244899c) を参照しました。キャラクターと会話は、この紹介動画のために制作しました。

- **Omoi** は、[Omoi Liveの回答例 `live-1`](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/スクリプト/selection-preview.js#L5) の「連絡があれば30分かな。」「10分待って、先に入る。」をもとに、待ち合わせの時計の前からカフェまでの会話を描いています。
- **Omoi Kids 登場** は、[カード01「公園のルール」](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/kids/cards.js#L9-L14) の問いと「近くで思いきり走れるのが、この公園だけだったら？」という追加の問いを使っています。
- **Omoi School** は、[深さ「低」の `support-001`](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/データ/質問/level2.json#L14-L16) をもとに、友達に声をかけるタイミングとその理由を描いています。
- **Omoi Kids for school** は、[カード04「町のお金」](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/kids/cards.js#L33-L38) の問いと意見の例をもとに、決め方を話し合う場面を描いています。

## ページの素材と動画の仕様

- PNGは本体の [資料/screenshots/v3.1](https://github.com/VIUK-Light/Omoi/tree/c19bcdc1600479c2beb4f80996789618d244899c/資料/screenshots/v3.1) から同じ名前で複製しています。ページに掲載したOmoi Liveの回答例は `levels-live.png` に表示されたものです。
- 「まずはお試し」の質問と追加の問いは本体の [trial.html](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/画面/対話/trial.html) にある bridge-032、bridge-010、bridge-029 の順です。既存の質問文は VIUK-Light の [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) によります。本体の権利表示は [LICENSE](LICENSE) と [NOTICE](NOTICE) に収録しています。
- 紹介文の「1,000を超える質問」は本体ホームの表記です。通常版の原本は `データ/質問/level2.json` 〜 `level4.json` です。質問データベースの「すべて」にはKidsの18枚も含まれます。
- 動画は1920×1080、30fps、H.264 / AACのMP4です。台詞は字幕で表示します。音声はSoundで制作したオリジナルのBGMのみで、ナレーションはありません。各動画の内容はプレーヤーの下で読めます。
- ポスターは上の表の順に `poster.webp`、`kids.webp`、`school.webp`、`kids-school.webp` です。一般向けの `poster.webp` はSNSでも使います。
- ページの開始ボタンの下と各動画の最後に「Omoi は無償で提供しています。」「アカウント登録は不要です。」と表示します。終了画面のURLは各サービスの入口です。

## 公開時の確認

1. [本体の公開手順](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/omoi-live/README.md) に合わせ、Omoi LiveのWorkerをフロントより先に更新します。
2. Omoi本体のv3.1を公開するタイミングで、公式サイトのv3.1も公開ブランチへ反映します。動画とポスターはこのページと同じ配信元に含まれ、動画サービスへのアップロードは不要です。
3. 製品紹介の3問と4本それぞれの再生・停止、リンク先の `/kids/`、`/school/`、`/school/kids/` を確認します。Newsに掲載する場合は実際の公開日と公開コミットを使います。
