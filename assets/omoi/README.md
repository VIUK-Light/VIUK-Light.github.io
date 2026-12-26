# Omoiの掲載画像と質問データ

## Omoi v3

- `v3/`には、製品紹介と資料で使うv3のスクリーンショットがあります。
- `v3/welcome.png`、`guide.png`、`teacher-guide.png`、`teacher-dashboard.png`は2026年12月26日に[Omoiのmain（fa1f4e3）](https://github.com/VIUK-Light/Omoi/tree/fa1f4e3f4d5315850574e4fa5189946cb9013970)をローカルで起動して撮影した初回の案内と授業の準備画面です。
- `v3/report-form.png`は同日の[7fd3a71](https://github.com/VIUK-Light/Omoi/tree/7fd3a712170ec736fe2c07abc435ff5f4eedde11)で質問報告フォームの上部を撮影したものです。実際の報告は送信していません。同じ版の `school-room.png`、`school-answers.png`、`student-join.png`、`student-submit.png` は授業画面のテストに用いる模擬ルームで撮影し、名前・回答・コードはすべて例示用です。
- `v3/live-guide/`は、Omoi Liveの入室・待機・記入・一斉表示の画面例です。`87a1e48`の画面を使用し、説明用のルームと意見を表示しています。
- `data/level2.json`〜`level4.json`は、Omoi Betaの`cf00baa`から同期した1,020問です。参照元、反映日、件数、SHA-256を記録しています。[同期元の記録](data/source.json)
- `data/versions.json`には各版のコミットと件数、公開タグの情報があります。`data/versions/<commit>/`には版ごとの質問JSONと照合情報があります。[版一覧](data/versions.json)

質問・解説などのコンテンツデータはVIUK-LightのCC BY-SA 4.0です。[Omoi v3の利用とライセンス](https://github.com/VIUK-Light/Omoi/blob/fa1f4e3f4d5315850574e4fa5189946cb9013970/README.md)

## 過去の画像

2026-11-08に、Omoiの公開元main（v2.1 / `3eeff5a9618ba1503d2716c6fe89d47d30bd710d`）と照合しました。

- `omoi-start-20261103.png`: 正本の[`docs/screenshots/home.png`](https://github.com/VIUK-Light/Omoi/blob/3eeff5a9618ba1503d2716c6fe89d47d30bd710d/docs/screenshots/home.png)を無加工で転載。
- `omoi-question-20261103.png`: 正本の[`docs/screenshots/question-level3.png`](https://github.com/VIUK-Light/Omoi/blob/3eeff5a9618ba1503d2716c6fe89d47d30bd710d/docs/screenshots/question-level3.png)を無加工で転載。
