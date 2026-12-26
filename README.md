# 大港趕場機

大港開唱（Megaport Festival）2027 的非官方粉絲工具：看卡司、Spotify 試聽、想看清單、擁擠人數、揪團地圖、覓食。

線上版：https://mega-a9c1c.web.app

## 檔案

- `index.html`：整個網站（單一檔案，卡司資料在 `L27`，覓食資料在 `FZ` / `FOOD27`）
- `firebase-config.js`：Firebase 網頁設定（前端公開用，安全性靠 `firestore.rules`）
- `firestore.rules`：Firestore 權限規則
- `og.jpg`：分享預覽圖

## 本機預覽

```sh
python3 -m http.server 8080
```

## 部署

```sh
npx firebase-tools deploy --only firestore:rules,hosting --project mega-a9c1c
```
