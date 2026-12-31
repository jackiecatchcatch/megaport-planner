// 小型靜態伺服器：把 site/ 資料夾放在 http://127.0.0.1:<port>，測試用。
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json'};
module.exports=(port=8090)=>new Promise(r=>{const s=http.createServer((q,res)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f==='/')f='/index.html';
  const p=path.join(ROOT,f);if(!p.startsWith(ROOT)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Content-Type':TYPES[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res)}).listen(port,'127.0.0.1',()=>r(s))});
