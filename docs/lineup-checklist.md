# 新一波卡司更新清單

官方公布新一波卡司時，照這份做。全部都在 `index.html`。

## 1. 加進 `L27`

- 照公布順序加在 `L27` 最後，編號接續：`{"id":"27-N","n":"團名","ft":"ft. 客串","tag":"國別","sp":["Spotify artist id"]}`。
- `n` 照官方寫法。客串放 `ft`，畫面上會變成小字。
- `tag`：官方沒標國家就是 `台灣`；有標的照官方寫，例如（JP）寫 `日本`。
- 同一位藝人出現在兩場（例如洪榮宏個人場和「黃奇斌 ft. 洪榮宏」），在 `NOTE` 補一句說明，卡片和抽屜會顯示，避免被當成重複資料。
- `sp`：主團放前面，客串有 Spotify 也加。找不到就留空陣列 `[]`，卡片會改成顯示「在 Spotify 搜尋」。

## 2. 確認 Spotify 是同一團

同名的藝人很多，搜尋排第一的常常不是同一團。判斷方式：

- 打開候選藝人的專輯清單，看發行年份、語言、廠牌是否對得上。
- 只出現在別人作品裡、沒有自己專輯的帳號，通常不是本人的主帳號。
- 外國團看國家和語言對不對。
- 拿不準就留空，寫在回報裡請另一個人確認。

## 3. 更新發現功能

- `NEW_FROM` 改成這一波第一組的編號，NEW 標會換到這一波。
- `BT` 為每一團補一首盲聽代表曲（Spotify track id）。避開 intro、live、remix、伴奏、demo、翻唱；只有 demo 的團才用 demo。沒有歌的團不用加，它不會出現在盲聽裡。
- `LINEUP_DATE` 改成今天，頁尾和卡司頁都會更新。

## 4. 測試

```sh
cd tests && npm run ui
```

測試會自己從頁面讀出組數、NEW 數、可盲聽數，不用改測試。要全部通過。

## 5. 合併與部署

部署和合併狀態要一致：一律從 `main` 部署。

1. 在工作分支 commit，push。
2. `git checkout main && git merge --ff-only <分支>`，push main。
3. 在 main 上 `npx firebase-tools deploy --only hosting --project mega-a9c1c`。
4. 確認線上和 main 一致：`curl -s https://mega-a9c1c.web.app/ | cmp - index.html`。

## 看「資料有誤」回報

使用者在抽屜按「資料有誤？」送出的回報存在 Firestore 的 `reports` 集合，前端讀不到。到 Firebase 主控台 → Firestore Database → `reports` 查看，每筆有 `k`（團的編號）、`t`（`name` 團名、`tag` 國別、`sp` 試聽、`other` 其他）、`m`（說明）、`at`（時間）。處理完可以在主控台刪掉。

## 看「許願池」

使用者的願望存在 Firestore 的 `wishes` 集合（前端讀不到）。到 Firebase 主控台 → Firestore Database → `wishes` 查看：文件編號是「匿名帳號編號_正規化團名」，`n` 是使用者寫的團名、`at` 是時間。同一團會有很多筆（每人一筆），數筆數就知道多少人許願。公布新一波時，使用者手機上會自動比對並提示「許願成真」，不用另外處理。

## 每次發布前檢查（2028-vision P2-15）

- `cd tests && npm run ui` 全過；改了 `firestore.rules` 再跑 `npm run rules` 和 `npm run e2e`。
- 手機實機（約 390px 寬）打開一次：頂部分頁不擠、卡片人數沒被「想看」鈕蓋住、抽屜能開能關。
- 抽屜關閉後不能被 tab 到（測試已涵蓋：關閉時 inert＋清空）。
- 部署後確認線上和 main 一致。
