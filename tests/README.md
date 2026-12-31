# 測試

三組測試都在本機跑，不會寫到線上的 Firebase。

| 指令 | 測什麼 | 需要 |
|---|---|---|
| `npm run ui` | 卡片、想看、覓食、發現順序、盲聽、隱私頁、回報入口（擋掉 Firebase） | Chrome、網路（Spotify） |
| `npm run rules` | `firestore.rules` 的每一條規則 | Java 25 |
| `npm run e2e` | 真的網頁接模擬器：想看 ±1、連點、兩個使用者、回報、揪團互看、存檔碼 | Java 25、Chrome、網路（Firebase SDK 從 gstatic 載入） |

## 第一次設定

```sh
cd tests
npm i
```

**Chrome**：預設用 `/Applications/Google Chrome.app`。路徑不同就設 `CHROME=/path/to/chrome`。

**Java 25**（`rules`、`e2e` 才需要）：firebase-tools 要求 Java 25 以上。任選一種：

- 設定 `JAVA_HOME` 指向已安裝的 JDK 25。
- 到 https://adoptium.net 下載 JDK 25 的 `.tar.gz`，解壓到 `~/.cache/megaport-jdk/`，不用安裝。

**Firestore 模擬器**：第一次執行 `npx firebase-tools setup:emulators:firestore`，它會下載到 `~/.cache/firebase/emulators/`。

`emu.js` 會自己啟動 Firestore 模擬器（port 8180）和 Auth 模擬器（port 9099），測完關掉。如果你已經自己開著，它會沿用。

## 什麼時候跑

- 改了 `index.html`：至少跑 `npm run ui`。
- 改了 `firestore.rules`：跑 `npm run rules` 和 `npm run e2e`，都過了再部署規則。
- 新增卡司：見 `docs/lineup-checklist.md`。

## 小知識

- 網址加 `?emu`（只限 127.0.0.1 / localhost）網頁才會連模擬器，線上不會觸發。
- 不接 Firebase 時，「擁擠」排序沒有人數可排，所以 UI 測試不檢查擁擠排序的結果。
