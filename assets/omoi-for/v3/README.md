# Omoi for Series v3 の実画面

Couples、Us のゲーム選択と「なんて答える？」の画面は [Omoi-for-Series の v3、415e2de](https://github.com/VIUK-Light/Omoi-for-Series/tree/415e2de4b84a59c966c86d105f9e870bcf2d015c) をローカルで動かし、Chromium で撮影しました。Omoi Live の画面にはテスト用の参加者と回答を使用しています。以下の表のその他の PNG は [44bc7d72 の docs/screenshots/](https://github.com/VIUK-Light/Omoi-for-Series/tree/44bc7d72/docs/screenshots) から取得しました。ホーム、Adults、Self-Care も 415e2de の画面です。Adults は公開サイトと同じく、端末を選ばずに始める設定で撮影しました。Couples のメニューは、紹介用にクイズ名の下のバッジだけを非表示にして撮影しました。PNG 自体は加工していません。

| ファイル | 画面 |
| --- | --- |
| `home-v3.png` | 4シリーズの一覧 |
| `couples-v3-modes.png` | Couples のゲーム選択（ふたりの話 / 恋の相談室 / ふたりクイズ） |
| `couples-quiz-create.png` | Couples のふたりクイズで本音とおとりを決める画面 |
| `couples-quiz-guess.png` | Couples のふたりクイズで相手の本音を予想する画面 |
| `us-v3-menu.png` | Us のゲーム選択 |
| `us-v3-sync.png` | Us の「ひとりじめ」 |
| `us-v3-split.png` | Us の「ぴったり半分」（本音役の選択） |
| `us-v3-split-reveal.png` | Us の「ぴったり半分」（ぴったり分かれた答え合わせ） |
| `us-v3-predict.png` | Us の「なんて答える？」（遊び方の説明カード） |
| `us-v3-everyone.png` | 主役が旅行のお題について「そう」か「ちがう」を選ぶ画面 |
| `us-v3-handoff.png` | Us の「なんて答える？」（スマホの受け渡し） |
| `us-v3-guess.png` | Us の「なんて答える？」（みんなの予想） |
| `us-v3-score.png` | Us の「なんて答える？」（答え合わせ） |
| `us-v3-condition.png` | 答え合わせのあとに条件を変えて話すカードの裏面 |
| `us-v3-live.png` | Us の Omoi Live（各自の端末で回答） |
| `adults-v3-modes.png` | Adults の遊び方選択（大人向け） |
| `self-care-v3-modes.png` | Self-Care の設定選択（Lite / Deep、通常 / 深掘り） |

## 使い方と資料

2026年12月26日に[公開元main（959a9b9）](https://github.com/VIUK-Light/Omoi-for-Series/tree/959a9b940118671631386c636dd5c27739de7098)をローカルで開き、Chromiumの390 × 844の画面で撮影しました。`entry-couples.png`、`entry-us.png`、`entry-adults.png`、`entry-self-care.png`は各シリーズの開始画面です。`live-adults.png`は部屋を作るか合流するかを選ぶ画面です。Adultsの質問や回答は表示していません。

以下のCouplesの画面は、同日に[公開元main（1225192）](https://github.com/VIUK-Light/Omoi-for-Series/tree/12251929c03a1cb3128f2a033745c861e95669e3)のLiveサーバーをローカルで立ち上げ、2つのブラウザーから同じ部屋に入って撮影しました。以下の名前、コード、意見、予想はすべて説明用です。画像は幅390pxでページ全体を撮影しました。

| ファイル | 画面 |
| --- | --- |
| `couples-invite.png`、`couples-join.png` | 招待する人の待機画面と、リンクを開いた人の合流画面 |
| `couples-confirm.png`、`couples-ready.png` | 招待された人が設定を確認する画面と、確認後にホストが問いを選ぶ画面 |
| `couples-write.png` | 「ふたりの話」の意見を送る前の画面 |
| `couples-predict.png`、`couples-reveal.png` | 相手の意見が伏せられた予想画面と、ふたりの意見が開いた画面 |
| `couples-recap.png` | 1問を終えたあとの振り返り |

これまでのシリーズのカード画面は [../screenshots/](../screenshots/) にあります。

## 紹介動画

[製品紹介](../../../omoi-for.html#intro-video) には1分版、[v3 の特集](../../../news-omoi-for-v3.html#intro-video) には2分版を掲載しています。どちらも動画の内容を文章で読めます。

| 動画 | 内容 | ポスター |
| --- | --- | --- |
| [30秒](omoi-for-v3-30s.mp4) | 雨の日の三択から4つのシリーズを紹介 | [画像](omoi-for-v3-30s-poster.webp) |
| [1分](omoi-for-v3.mp4) | イラストと実画面でたどる会話ゲーム | [画像](omoi-for-v3-poster.webp) |
| [2分](omoi-for-v3-120s.mp4) | 実際の操作画面で見る各シリーズと Omoi Live の使い方 | [画像](omoi-for-v3-120s-poster.webp) |

3本とも 1920×1080、30 fps、H.264 / AAC です。2分版では v3 の端末別の表示や、テスト用のルームでの出題・予想・答え合わせも紹介しています。
