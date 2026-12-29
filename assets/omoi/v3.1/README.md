# Omoi v3.1 の紹介ページと動画

[製品紹介](../../../omoi.html)に、Omoi本体の画面で社会問題についての対話を紹介する動画を1本、子どもや学校向けの短編アニメを3本掲載します。ホームとプロジェクト一覧からは一般向けの動画に直接移動できます。各動画は個別に再生し、再生が終わるとそのまま停止します。

| 動画 | 長さ | ページ内のリンク | 話題 |
| --- | --- | --- | --- |
| [Omoi](omoi-v3.1.mp4) | 90秒 | [一般向け](../../../omoi.html#intro-video) | 災害時のSNS、親の介護。立場を変えると、答えも変わる？ |
| [Omoi Kids 登場](omoi-kids-v3.1.mp4) | 32秒 | [子どもと一緒に](../../../omoi.html#kids) | 「公園では走らない」というルールを作る？ |
| [Omoi School](omoi-school-v3.1.mp4) | 27秒 | [授業の準備](../../../omoi.html#student) | 自習中に動画を見ている友達に、いつ声をかける？ |
| [Omoi Kids for school](omoi-kids-for-school-v3.1.mp4) | 29秒 | [低学年の教室](../../../omoi.html#kids-school) | 水のみ場とベンチ。どちらを作るか、どう決める？ |

## 動画の問いと出典

[Omoi v3.1 の c19bcdc](https://github.com/VIUK-Light/Omoi/tree/c19bcdc1600479c2beb4f80996789618d244899c) を参照しました。子どもや学校向けの3本には、オリジナルのペンギンと猫が登場します。

- **Omoi** は、災害時にSNSで見た未確認の救助要請を広めるかどうかを問います（`r6-07-01-l3`）。Omoi Liveでアオとレンの意見を見比べた後、現地にいる家族と連絡が取れない立場でもう一度考えます（`r6-07-01-l4`）。投票の義務化、ガソリンの使用量に応じた負担、死刑、臓器提供、親の介護を取り上げ、会話のヒントも紹介します。
- **Omoi Kids 登場** は、[カード01「公園のルール」](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/kids/cards.js#L9-L14) の問いと「近くで思いきり走れるのが、この公園だけだったら？」という追加の問いを使っています。
- **Omoi School** は、[深さ「低」の `support-001`](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/データ/質問/level2.json#L14-L16) をもとに、友達に声をかけるタイミングとその理由を描いています。
- **Omoi Kids for school** は、[カード04「町のお金」](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/kids/cards.js#L33-L38) の問いと意見の例をもとに、決め方を話し合う場面を描いています。

### 一般向け動画の終盤に並ぶ15枚の質問カード

本体の「自分で選ぶ」で以下の15問を個別に選択し、実際に表示されたカードを撮影しました。

| 原本 | 話題と質問ID |
| --- | --- |
| [深さ「中」](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/データ/質問/level3.json) | 災害時のSNS `r6-07-01-l3`、投票の義務化 `politics-001`、ガソリンの負担 `r6-06-01-l3`、死刑 `justice-001`、臓器提供 `medicine-001` |
| 深さ「中」 | AIによる採用判断 `technology-006`、大学の授業料 `education-001`、実名報道 `media-001`、顔認証 `technology-007`、地域の予算 `ethics-008` |
| [深さ「高」](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/データ/質問/level4.json) | 現地の家族と連絡が取れない場合 `r6-07-01-l4`、年金と保険料 `r6-04-01-l4`、介護と仕事を子・親・きょうだいの立場から考える `caregiving-006`、`caregiving-005`、`caregiving-007` |

## ページの素材と動画の仕様

- 一般向けの動画は、Omoi v3.1（`c19bcdc`）をローカルで開き、Chromiumで撮影しました。Omoi Liveのアオとレンは架空の参加者です。紹介用の回答例を入力した実画面を使っています。画面の拡大やテロップは動画用の演出です。
- サイトの `education.png` と `education-live.png` もローカルで撮影しました。その他のPNGは本体の [資料/screenshots/v3.1](https://github.com/VIUK-Light/Omoi/tree/c19bcdc1600479c2beb4f80996789618d244899c/資料/screenshots/v3.1) から同じ名前で複製しています。
- 紹介ページでは、この15問から8問を選びました。「災害とSNS」2問、「介護と仕事」3問、「ほかの社会問題」3問（大学の授業料・顔認証・地域の予算）です。場面文と一部の問いを短く編集し、各カードの「話を深める」には原文のヒントを1つずつ載せています。
- 既存の質問文・場面文とその翻案は VIUK-Light の [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) によります。動画4本の質問文の出典とライセンスは、製品紹介ページ、各MP4のメタデータ、配布用ZIPに記載しています。本体の権利表示は [LICENSE](LICENSE) と [NOTICE](NOTICE) に収録しています。
- 紹介文の「1,000を超える質問」は本体ホームの表記です。通常版の原本は `データ/質問/level2.json` 〜 `level4.json` です。質問データベースの「すべて」にはKidsの18枚も含まれます。
- 動画は1920×1080、30fps、H.264 / AACのMP4です。台詞は字幕で表示します。音声はSoundで制作したオリジナルのBGMのみで、ナレーションはありません。各動画の内容はプレーヤーの下で読めます。
- ポスターは上の表の順に `poster.webp`、`kids.webp`、`school.webp`、`kids-school.webp` です。一般向けの `poster.webp` はSNSでも使います。災害時のSNS、介護、投票のカードを重ね、「立場を変えると、答えも変わる？」と問いかけます。
- ページの開始ボタンの下と各動画の最後に「Omoi は無償で提供しています。」「アカウント登録は不要です。」と表示します。終了画面のURLは各サービスの入口です。

## 公開時の確認

1. [本体の公開手順](https://github.com/VIUK-Light/Omoi/blob/c19bcdc1600479c2beb4f80996789618d244899c/omoi-live/README.md) に合わせ、Omoi LiveのWorkerをフロントより先に更新します。
2. Omoi本体のv3.1を公開するタイミングで、公式サイトのv3.1も公開ブランチへ反映します。動画とポスターはこのページと同じ配信元に含まれ、動画サービスへのアップロードは不要です。
3. 製品紹介の3テーマ・8問の切り替え、動画4本それぞれの再生・停止、リンク先の `/kids/`、`/school/`、`/school/kids/` を確認します。Newsに掲載する場合は実際の公開日と公開コミットを使います。
