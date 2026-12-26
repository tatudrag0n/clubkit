# ClubKit 検証手順（デモ環境）

本番データを汚さずに必須条件1〜6を検証するための手順。
デモ部活は実在の部活と完全に分離された使い捨て環境で、書き込み操作を
しても実データには影響しない。

## デモ環境の仕組み

- `POST /api/demo` — シード済みデモ部活を新規作成し、member / leader /
  advisor の3コードと boardToken を返し、部長セッションのCookieを発行する。
  呼ぶたびに新しい独立したデモ部活ができる（＝それ自体がリセット）。
- `POST /api/demo/reset` — デモ部活のセッションでのみ有効。そのデモ部活の
  データを消してシード状態に戻す（コードは変わらない）。実在の部活では 403。
- デモ部活は作成から7日で自動削除される。
- シード内容: 部員5名（部長・部員3・顧問）、確認済み欠席1件、未確認欠席1件、
  固定連絡2件、投票1件（3票入り）、行事2件、引継ぎ回答5件、イベント記録2件、
  会計3件、待ち時間スポット3件。

## 手順（curl）

```bash
B=https://clubkit.mct-official.com
# 1) デモ作成（部長セッション + 3コード取得）
curl -s -c leader.jar -X POST $B/api/demo
# 返ってきた codes.member / codes.leader / codes.advisor を控える

# 2) 役割入室（条件1）: 部員コード・顧問コードで別セッション
curl -s -c member.jar -X POST $B/api/join -H 'content-type: application/json' \
  -d '{"code":"<memberコード>","name":"Verifier Member","part":"Alto"}'
curl -s -c advisor.jar -X POST $B/api/join -H 'content-type: application/json' \
  -d '{"code":"<advisorコード>","name":"Verifier Advisor","part":"顧問"}'
curl -s -b member.jar $B/api/dashboard   # me.role=member、欠席は自分のみ
curl -s -b leader.jar $B/api/dashboard   # me.role=leader、全欠席+unconfirmed数
curl -s -b advisor.jar $B/api/dashboard  # me.role=advisor、detailが見える

# 3) 欠席送信→集約（条件2）: 部員で送信、部長の一覧に反映
curl -s -b member.jar -X POST $B/api/absences -H 'content-type: application/json' \
  -d '{"date":"2026-12-25","category":"体調不良 / Sick","detail":"検証用"}'
curl -s -b leader.jar $B/api/dashboard   # absencesに増え、detailは空（詳細は顧問と送信者本人のみ）
curl -s -b advisor.jar $B/api/dashboard  # detailが見える

# 4) 未確認表示（条件3）: dashboard.unconfirmed と status=pending を確認。
#    部長が確認すると減る:
curl -s -b leader.jar -X POST $B/api/absences/<id>/confirm

# 5) 引継ぎ生成（条件4）
curl -s -b leader.jar -X POST $B/api/handover/answers -H 'content-type: application/json' \
  -d '{"roleName":"検証役","questionKey":"weekly","answer":"検証用の回答"}'
curl -s -b leader.jar $B/api/handover/document   # Markdown引継ぎ書に含まれる

# 6) ハイライト・投票・カレンダー（条件5）: dashboard の
#    announcements(pinned) / polls(counts) / events を確認。投票:
curl -s -b member.jar -X POST $B/api/polls/<pollId>/vote \
  -H 'content-type: application/json' -d '{"optionIdx":1}'
curl -s -b member.jar $B/api/dashboard   # counts が増える

# 7) 他部活データ不可視（条件6）: 別デモを作成し、そちらのセッションで
#    最初のデモの欠席が見えないこと、未認証で 401 になることを確認
curl -s $B/api/dashboard                 # 401
curl -s -c other.jar -X POST $B/api/demo
curl -s -b other.jar $B/api/dashboard    # 自分のデモのデータのみ

# 8) リセット
curl -s -b leader.jar -X POST $B/api/demo/reset
curl -s -b leader.jar $B/api/dashboard   # シード状態に戻っている
```

## 注意

- 検証で作ったデモ部活は7日後に自動削除される。手動で消す必要はない。
- レート制限あり（demo 20回/時/IP、join 30回/時/IP）。

## 追加確認（2026-12-20 欠陥3件修正後）

- 引継ぎ回答: 部員セッションで `POST /api/handover/answers` → 403。部長・顧問のみ 200。
- 欠席二重送信: 同一会員・同一日付・同一カテゴリの2回目は 200 `duplicate:true` で同一ID、集約一覧は1件。
- 公開ボード: 未ログインで `GET /board/<boardToken>` → 200（リダイレクトなし）でボード画面が描画され、`/api/board/<boardToken>` がスポット一覧を返す。

## 追加確認（2026-12-20 実ブラウザ欠陥4件修正後）

- コード入室: 発行コードは見間違いやすい文字（B/8、S/5、Z/2、G/6、O/0、I/1、L、U）を
  除いた文字集合で発行。入力はNFKC正規化（全角IME入力可）＋空白・ダッシュ・長音を除去。
  ハイフン無し・小文字・全角・空白入りでも入室できる。
- コード表示モーダルと設定の再発行直後にコピーボタンあり。コードはハッシュのみ保存のため
  再表示はできない（安全のため）。紛失・漏洩時は設定から再発行（部長・顧問のみ、
  顧問コードは顧問のみ）。再発行すると旧コードは404になる。
- 欠席詳細は顧問と送信者本人だけに表示（部長・他部員には空で返る）。文言もその旨に修正。
- 入室エラーは日本語化され、入室フォーム内に表示される。

## 追加確認（2026-12-20 中欠陥2件修正後）

- コード保存は HMAC-SHA256＋サーバ側pepper（Workerシークレット、DB・リポジトリ外）。
  保存形式は `v2:<hex>`。旧方式（ソルト無しSHA-256）の既存コードは入室成功時に
  自動でv2へ移行し、コード自体は変わらない。
- コード再発行時、その役割で入室済みの他の端末のセッションは失効する
  （再発行した本人のセッションは維持）。旧コードでの入室は404。
- 引継ぎ記録の追加は部長・顧問のみ（部員は403）。
- 存在しない欠席IDへのconfirmは404。

## 追加確認（2026-12-26 QR・モバイル・プライバシー）

- 待ち時間タブのQRコードは同一オリジンの `public/qr.js` で生成される
  （CDN読み込みはCSP `script-src 'self'` で遮断され、本番で表示されていなかった）。
  ペイロードは大文字URL（英数字モード、QRバージョン4）で、
  `/BOARD/<TOKEN大文字>` でも公開ボードが開く。生成行列は独立デコーダ（jsQR）で
  読み取り確認済み（ランダムトークン30件含む）。
- 360px幅で横スクロールなし（グリッド最小幅とタップ領域44pxを修正）。
- プライバシーページに運営者・連絡先・保管期間（デモ7日、セッション60日、
  実データは削除申し出まで）を明記。
