// 端到端測試：真的網頁接本機 Firestore + Auth 模擬器（網址加 ?emu），不碰線上資料。
// 測：想看 ±1、連點、舊版想看、兩個使用者、資料有誤回報、揪團互看、8 碼存檔、舊 6 碼存檔。
// 執行：cd tests && npm run e2e      （需要 Java 25，見 emu.js；Firebase SDK 從 gstatic 載入，要有網路）
const fs=require('fs'),path=require('path'),pp=require('puppeteer-core'),serve=require('./serve'),emu=require('./emu');
const {initializeTestEnvironment}=require('@firebase/rules-unit-testing');
const {doc,getDoc,getDocs,collection,setDoc,setLogLevel}=require('firebase/firestore');setLogLevel('silent');
const CHROME=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT=8091,U=`http://127.0.0.1:${PORT}/index.html?emu`,W=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+m)};
const until=async(fn,ms=8000)=>{const t=Date.now();let v;while(Date.now()-t<ms){v=await fn();if(v)return v;await W(250)}return v};

(async()=>{
const stop=await emu.start({auth:true});
const env=await initializeTestEnvironment({projectId:'mega-a9c1c',firestore:{host:'127.0.0.1',port:8180,rules:fs.readFileSync(path.join(__dirname,'../firestore.rules'),'utf8')}});
await env.clearFirestore();
await fetch('http://127.0.0.1:9099/emulator/v1/projects/mega-a9c1c/accounts',{method:'DELETE'}).catch(()=>{});
const admin=async fn=>{let v;await env.withSecurityRulesDisabled(async c=>{v=await fn(c.firestore())});return v};
const counts=()=>admin(async d=>(await getDoc(doc(d,'stats','counts'))).data()||{});
const nMarks=()=>admin(async d=>(await getDocs(collection(d,'marks'))).size);

const srv=await serve(PORT),b=await pp.launch({executablePath:CHROME,headless:'new'});
const errs=[];
// 每個使用者一個獨立瀏覽器環境（各自的 localStorage 與匿名帳號）
const user=async(ls={})=>{const ctx=await b.createBrowserContext(),p=await ctx.newPage();await p.setViewport({width:390,height:900});
  p.on('pageerror',e=>errs.push(e.message));await p.setRequestInterception(true);p.on('request',r=>/open\.spotify|scdn/.test(r.url())?r.abort():r.continue());
  await p.evaluateOnNewDocument(l=>{if(!sessionStorage.x){localStorage.clear();localStorage.setItem('mp26set',JSON.stringify({day:'2027',view:'grid',v27:1}));for(const k in l)localStorage.setItem(k,JSON.stringify(l[k]));sessionStorage.x=1}},ls);
  await p.goto(U);await until(()=>p.evaluate(()=>!!window.MP?.remote));p.ctx=ctx;return p};
const heart=(p,id)=>p.evaluate(i=>document.querySelector(`.card[data-id="${i}"] .cheart`).click(),id);

// ---------- 想看 ±1
const a=await user();
ok(await a.evaluate(()=>!!window.MP.remote),'網頁連上模擬器');
await heart(a,'27-5');ok((await until(async()=>(await counts())['27-5']===1))===true,'按想看 → 人數 1');
ok(await nMarks()===1,'同時建立一筆想看紀錄');
await heart(a,'27-5');ok((await until(async()=>(await counts())['27-5']===0))===true,'取消 → 人數 0');
ok(await nMarks()===0,'紀錄一起刪掉');
await a.evaluate(()=>{const h=document.querySelector('.card[data-id="27-6"] .cheart');for(let i=0;i<5;i++)h.click()});await W(2500);
ok((await counts())['27-6']===1,'連點 5 下（單數）→ 人數 1，不會灌票');
ok(await a.evaluate(()=>document.querySelector('.card[data-id="27-6"]').classList.contains('on')),'連點後畫面是想看狀態');
const b2=await user();await heart(b2,'27-6');ok((await until(async()=>(await counts())['27-6']===2))===true,'第二個人按 → 人數 2');
ok(await until(()=>a.evaluate(()=>(document.querySelector('.card[data-id="27-6"] .cb .t')?.textContent||'').includes('2'))),'第一個人的畫面即時看到 2');
// 舊版想看（存在本機、雲端沒有紀錄）：取消時不扣人數
await admin(d=>setDoc(doc(d,'stats','counts'),{'27-7':3},{merge:true}));
const old=await user({mp26favs:['27-7']});await heart(old,'27-7');await W(2000);
ok((await counts())['27-7']===3,'舊版想看取消時不扣別人的票');

// ---------- 資料有誤回報
await a.evaluate(()=>document.querySelector('.card[data-id="27-12"] .cov').click());await W(400);
await a.evaluate(()=>document.querySelector('#rep').open=true);
ok(await a.$eval('#repsend',e=>e.disabled),'沒選類型不能送');
await a.click('#rep input[value="sp"]');await a.type('#repm','這不是同一團');await a.click('#repsend');
const reps=await until(()=>admin(async d=>(await getDocs(collection(d,'reports'))).docs.map(x=>x.data())).then(r=>r.length?r:null));
ok(reps&&reps[0].k==='27-12'&&reps[0].t==='sp'&&reps[0].m==='這不是同一團'&&reps[0].at,'回報存進 reports');
ok(await until(()=>a.evaluate(()=>!!document.querySelector('#repok'))),'送出後顯示已收到');
await a.click('#pclose');

// ---------- 許願池
await a.evaluate(()=>document.querySelector('#wish27').click());await W(300);
for(const v of ['落日飛車','草東沒有派對']){await a.evaluate(()=>{document.querySelector('#wishin').value=''});await a.type('#wishin',v);await a.evaluate(()=>document.querySelector('#wishf').requestSubmit());await W(800)}
const ws=await until(()=>admin(async d=>(await getDocs(collection(d,'wishes'))).docs.map(x=>({id:x.id,...x.data()}))).then(r=>r.length===2?r:null),10000);
ok(ws&&ws.every(w=>w.at&&w.id.endsWith('_'+w.n)),'願望寫進 wishes（文件編號含匿名帳號）');
const wu=await admin(async d=>(await getDocs(collection(d,'wu'))).docs.map(x=>x.data().n));ok(wu.length===1&&wu[0]===2,'每人計數 2');
await a.evaluate(()=>document.querySelector('#pclose').click());await W(300);

// ---------- 揪團
await a.evaluate(()=>document.querySelector('#grptab').click());await W(300);
await a.type('#gname','阿明');await a.click('#gnew');
const g=await until(()=>a.evaluate(()=>JSON.parse(localStorage.getItem('mp26grp')||'null')),10000);
ok(/^[2-9A-HJKMNP-Z]{6}$/.test(g||''),'開團拿到 6 碼團代碼 '+g);
await b2.evaluate(()=>document.querySelector('#grptab').click());await W(300);
await b2.type('#gname','小B');await b2.type('#gcodein',g);await b2.evaluate(()=>document.querySelector('#gjoinf').requestSubmit());
ok(await until(()=>b2.evaluate(()=>document.querySelector('#grptab').textContent.includes('2 人')),25000),'加入的人看到 2 人');
ok(await until(()=>a.evaluate(()=>document.querySelector('#grptab').textContent.includes('2 人')),15000),'團主也看到 2 人');

// ---------- 存檔碼
await a.click('#savebtn');await W(300);await a.click('#mkcode');
const code=await until(()=>a.evaluate(()=>JSON.parse(localStorage.getItem('mp26code')||'null')));
ok(/^[2-9A-HJKMNP-Z]{8}$/.test(code||''),'產生 8 碼存檔碼 '+code);
const saved=await until(()=>admin(async d=>(await getDoc(doc(d,'saves',code))).data()));
ok(saved&&saved.f.includes('27-6'),'存檔寫進雲端，內容有想看的團');
const c=await user();await c.click('#savebtn');await W(300);await c.type('#codein',code.slice(0,4)+'-'+code.slice(4));
await c.evaluate(()=>document.querySelector('#loadf').requestSubmit());
ok(await until(()=>c.evaluate(()=>(localStorage.getItem('mp26favs')||'').includes('27-6'))),'別台用 4-4 格式讀回存檔');
await admin(d=>setDoc(doc(d,'saves','K7PQ2X'),{f:['27-9'],keep:[],pace:1,t:1}));
const d6=await user();await d6.click('#savebtn');await W(300);await d6.type('#codein','K7P-Q2X');
await d6.evaluate(()=>document.querySelector('#loadf').requestSubmit());
ok(await until(()=>d6.evaluate(()=>(localStorage.getItem('mp26favs')||'').includes('27-9'))),'舊的 6 碼存檔還讀得回來');

ok(errs.length===0,'沒有 JS 錯誤 '+errs.join(' | '));
await b.close();srv.close();await env.cleanup();stop();
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
