// UI 回歸測試：P0 三項、發現功能、盲聽。擋掉 Firebase（不寫入任何共享資料），只有 Spotify 連網。
// 執行：cd tests && npm i && npm run ui      （Chrome 路徑可用環境變數 CHROME 指定）
const pp=require('puppeteer-core'),serve=require('./serve');
const CHROME=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT=8090,U=`http://127.0.0.1:${PORT}/index.html`,W=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+m)};
const blockFirebase=async p=>{await p.setRequestInterception(true);p.on('request',r=>/gstatic|firestore|firebase|identitytoolkit|securetoken/.test(r.url())?r.abort():r.continue())};
const fresh=(extra={})=>p=>p.evaluateOnNewDocument(e=>{if(!sessionStorage.x){localStorage.clear();localStorage.setItem('mp26set',JSON.stringify({day:'2027',view:'grid',v27:1,...e.set}));for(const k in e.ls)localStorage.setItem(k,JSON.stringify(e.ls[k]));sessionStorage.x=1}},{set:extra.set||{},ls:extra.ls||{}});
(async()=>{
const srv=await serve(PORT),b=await pp.launch({executablePath:CHROME,headless:'new'});
const page=async(opt)=>{const p=await b.newPage();await p.setViewport({width:390,height:900});p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await blockFirebase(p);await fresh(opt)(p);await p.goto(U);await W(1200);return p};

// ---------- 資料（從頁面讀，之後新增卡司不用改測試）
let p=await page({ls:{mp26cc:{}}});
const D=await p.evaluate(()=>{const L=JSON.parse(document.documentElement.innerHTML.match(/const L27=(\[.*?\]);/)[1]),BT=JSON.parse(document.documentElement.innerHTML.match(/const BT=(\{.*?\});/)[1]),NF=+document.documentElement.innerHTML.match(/const NEW_FROM=(\d+)/)[1],food=/const SHOWFOOD=true/.test(document.documentElement.innerHTML);return{food,n:L.length,names:L.map(a=>a.n),newN:L.filter(a=>+a.id.slice(3)>=NF).length,NF,blind:L.filter(a=>BT[a.id]).length}});
console.log(`資料：${D.n} 組、最新一波 ${D.newN} 組（NEW_FROM=${D.NF}）、可盲聽 ${D.blind} 組`);

// ---------- P0-2 / P0-3
ok((await p.$eval('.card .cb .t',e=>e.textContent)).includes('—'),'P0-2 連不到人數時顯示「—」不顯示 0');
await p.click('.card[data-id="27-12"] .cheart');await W(300);
let st=await p.evaluate(()=>({on:document.querySelector('.card[data-id="27-12"]').classList.contains('on'),pan:document.querySelector('#pan').classList.contains('v'),favs:localStorage.getItem('mp26favs')}));
ok(st.on&&!st.pan&&st.favs.includes('27-12'),'P0-3 卡片 ♡ 直接想看、不開抽屜');
await p.click('.card[data-id="27-12"] .cov');await W(400);ok(await p.evaluate(()=>document.querySelector('#pan').classList.contains('v')),'P0-3 點卡片其他地方開抽屜');
await p.click('#pclose');await W(800);await p.click('.card[data-id="27-12"] .cheart');await W(300);
await p.click('#mine27');await W(300);ok(await p.evaluate(()=>document.querySelector('#pan .mine').innerText.includes('在卡片上按「♡ 想看」')),'P0-3 沒有想看時，清單提示和入口一致');await p.click('#pclose');await W(500);
// ---------- P0-1（覓食關閉時只檢查分頁藏好）
if(!D.food){ok(await p.evaluate(()=>getComputedStyle(document.querySelector('[data-d="food"]')).display==='none'&&!document.querySelector('.foot').innerText.includes('覓食')),'覓食分頁和頁尾說明已隱藏')}else{
await p.click('[data-d="food"]');await W(200);await p.click('.pick [data-yum="香茗茶行1946"]');await W(200);
await p.type('#fq','咖啡');await p.click('#fmine');await W(200);
let f=await p.evaluate(()=>({q:document.querySelector('#fq').value,chips:[...document.querySelectorAll('.fchips .fi')].map(e=>e.textContent)}));
ok(f.q===''&&f.chips.some(x=>x.includes('香茗')),'P0-1 點「我想吃」清除搜尋並看到收藏');
await p.type('#fq','咖啡');await W(200);
ok(await p.evaluate(()=>(document.querySelector('.empty')?.textContent||'').includes('在想吃清單裡沒有結果')&&!!document.querySelector('#fclr')),'P0-1 想吃模式搜尋無結果有說明和清除鈕');}
ok(p.errs.length===0,'P0 沒有 JS 錯誤 '+p.errs.join('|'));await p.close();

// ---------- 發現
p=await page({set:{s27:'disc'},ls:{mp26cc:{'27-9':5,'27-3':3,'27-4':3,'27-8':3,'27-5':2,'27-2':1}}});
let o=await p.evaluate(()=>[...document.querySelectorAll('.card')].map(c=>c.dataset.id));
ok(o.length===D.n,`卡片 ${o.length} 張`);ok(+o[0].slice(3)>=D.NF,'發現順序第一張是最新一波');ok(!o.slice(0,6).includes('27-9'),'人數最多的團不在前 6');
ok(await p.$$eval('.tag.new',e=>e.length)===D.newN,`NEW 標 ${D.newN} 張`);
await p.reload();await W(1000);ok((await p.evaluate(()=>[...document.querySelectorAll('.card')].map(c=>c.dataset.id))).join()===o.join(),'同一天重新載入順序不變');
const picks=[];for(let i=0;i<10;i++){picks.push(await p.$eval('.rand b',e=>e.textContent));await p.click('#reroll');await W(80)}
ok(new Set(picks).size===10,'隨機一團連抽 10 次不重複');
await p.click('#sort27s [data-s="ann"]');await W(100);ok((await p.$eval('.card',e=>e.dataset.id))==='27-1','公布順序第一張是 27-1');
await p.click('#sort27s [data-s="disc"]');await W(100);

// ---------- 盲聽
await p.click('#goblind');await W(800);
const leak=async()=>{const txt=await p.evaluate(()=>document.querySelector('#main').innerText+' '+document.title+' '+document.querySelector('#bplay')?.outerHTML+' '+[...document.querySelectorAll('#main [title],#main [aria-label]')].map(e=>(e.title||'')+(e.getAttribute('aria-label')||'')).join(' '));return D.names.filter(n=>txt.includes(n))};
ok((await leak()).length===0,'盲聽畫面與 DOM 沒有團名');
ok(await p.$$eval('#bmask',e=>e.length)===1,'播放器整塊遮住');
try{await p.waitForFunction(()=>!document.querySelector('#bpbtn').disabled,{timeout:15000});
  const fa=await p.evaluate(()=>{const fr=document.querySelector('#bplay iframe');return fr&&{t:fr.title,ah:fr.getAttribute('aria-hidden'),ti:fr.tabIndex}});
  ok(fa&&fa.t==='盲聽播放器'&&fa.ah==='true'&&fa.ti===-1,'揭曉前 iframe 標題中性、不進無障礙樹 '+JSON.stringify(fa));
  ok((await leak()).length===0,'播放器載入後仍沒有團名');
  await p.click('#bpbtn');await W(4000);const ps=await p.evaluate(()=>({st:document.querySelector('#bpst').textContent,w:parseFloat(document.querySelector('#bpprog').style.width)||0}));
  ok(ps.st.includes('播放中')&&ps.w>0,'按 ▶ 真的在播 '+JSON.stringify(ps));
  await p.click('#bpbtn');await W(800);ok((await p.$eval('#bpst',e=>e.textContent)).includes('暫停'),'再按暫停');
}catch(e){ok(false,'Spotify 播放器沒載入（需要網路）：'+e.message)}
await p.click('#blwant');await W(500);
const rev=await p.evaluate(()=>({name:document.querySelector('.bname')?.textContent,mask:document.querySelectorAll('#bmask').length,t:document.querySelector('#bplay iframe')?.title,favs:JSON.parse(localStorage.mp26favs||'[]').length}));
ok(rev.name&&rev.mask===0&&rev.favs===1,'想看後揭曉並加入想看 '+rev.name);ok(!rev.t||rev.t==='Spotify 播放器','揭曉後 iframe 標題恢復');
const served=[1];for(let i=0;i<D.n+3;i++){const nx=await p.$('#blnext');if(!nx)break;await nx.click();await W(150);const sk=await p.$('#blskip');if(!sk)break;await sk.click();await W(100);served.push(1)}
const seen=await p.evaluate(()=>JSON.parse(localStorage.mp26seen));ok(seen.length===D.blind&&new Set(seen).size===seen.length,`盲聽 ${D.blind} 團不重複（${seen.length}）`);
ok(await p.evaluate(()=>document.body.innerText.includes('聽過一輪了')),'聽完一輪有提示');
ok(p.errs.length===0,'發現／盲聽沒有 JS 錯誤 '+p.errs.join('|'));
// ---------- review 2026-12-31：搜尋篩選、人數不跳、抽屜不留內容、洪榮宏兩場、盲聽說明、覓食同義詞
p=await page({set:{s27:'crowd'},ls:{mp26cc:{'27-9':5,'27-3':3}}});
const ids=()=>p.evaluate(()=>[...document.querySelectorAll('#cards27 .card')].map(c=>c.dataset.id));
await p.type('#q27','洪榮宏');await W(200);
let r=await ids();ok(r.length===2&&r.includes('27-7')&&r.includes('27-38'),'搜尋「洪榮宏」找到個人場和合演（含 ft.）');
ok(await p.evaluate(()=>document.querySelector('.card[data-id="27-7"] .cf').textContent.includes('另與黃奇斌')&&document.querySelector('.card[data-id="27-38"] .cf').textContent.trim()==='ft. 洪榮宏'),'洪榮宏個人場有標示，合演卡只寫 ft.');
ok(await p.evaluate(()=>document.activeElement.id==='q27'),'打字時輸入框不失焦');
ok((await p.$eval('#n27',e=>e.textContent)).includes('符合 2 組'),'顯示符合幾組');
await p.type('#q27','zzzz');await W(200);ok(await p.evaluate(()=>!!document.querySelector('#f27clr')),'沒結果時有清除鈕');
await p.click('#f27clr');await W(200);ok((await ids()).length===D.n,'清除後回到全部');
await p.click('#fch27 [data-f="nw"]');await W(200);ok((await ids()).length===D.newN,'只看 NEW');
await p.click('#fch27 [data-f="nw"]');await p.click('#fch27 [data-f="tag:日本"]');await W(200);
r=await p.evaluate(()=>[...document.querySelectorAll('#cards27 .card .tag:not(.new)')].map(e=>e.textContent));ok(r.length>0&&r.every(t=>t==='日本'),'國家篩選：只剩日本');
await p.click('#fch27 [data-f="tag:日本"]');await p.click('.card[data-id="27-12"] .cheart');await p.click('#fch27 [data-f="mine"]');await W(200);
ok((await ids()).join()==='27-12','只看想看');await p.click('#fch27 [data-f="mine"]');await W(200);
const before=(await ids()).join();
await p.evaluate(()=>window.MP.setCounts({'27-1':99,'27-2':50}));await W(200);
ok((await ids()).join()===before,'人數更新後卡片不重排');
ok((await p.$eval('.card[data-id="27-1"] .cb .t',e=>e.textContent)).includes('99'),'人數更新後數字有變');
await p.click('#sort27s [data-s="crowd"]');await W(200);ok((await ids())[0]==='27-1','使用者再切一次排序才照新人數排');
await p.click('.card[data-id="27-1"] .cov');await W(400);ok((await p.$eval('#pcnt',e=>e.textContent)).includes('99'),'抽屜顯示人數');
await p.click('#pclose');await W(600);
ok(await p.evaluate(()=>{const e=document.querySelector('#pan');return e.inert&&e.getAttribute('aria-hidden')==='true'&&e.innerHTML===''}),'抽屜關閉後清空內容並 inert');
await p.click('#goblind');await W(400);
ok(await p.evaluate(()=>document.querySelector('.blind').innerText.includes('在 Spotify 上找不到歌')),'盲聽說明少的團');
await p.click('#blback');await W(300);
if(D.food){await p.click('[data-d="food"]');await W(200);await p.type('#fq','coffee');await W(200);
const fc=await p.evaluate(()=>[...document.querySelectorAll('.fchips .fi')].map(e=>e.textContent));
ok(fc.some(t=>t.includes('咖啡')||t.includes('珈琲')||t.includes('珈啡'))&&fc.some(t=>/coffee/i.test(t)),'覓食搜尋 coffee 也找到中文「咖啡」 '+fc.length);
ok(await p.evaluate(()=>document.querySelector('.fhero .yr')?.textContent.includes('2024')),'覓食標示 2024 名單');}
ok(p.errs.length===0,'review 修改沒有 JS 錯誤 '+p.errs.join('|'));await p.close();

// ---------- 我的想看清單
p=await page({ls:{mp26favs:['27-3','27-40','27-1']}});
ok((await p.$eval('#mine27',e=>e.textContent)).includes('3'),'工具列顯示想看數');
await p.click('#mine27');await W(300);
let m=await p.evaluate(()=>({h:document.querySelector('#pan .mine h2').textContent,rows:[...document.querySelectorAll('#pan .mname')].map(e=>e.dataset.mopen),nw:document.querySelectorAll('#pan .mrow .tag.new').length,story:!!document.querySelector('#pan #mkstory')}));
ok(m.h.includes('3')&&m.rows.join()==='27-1,27-40,27-3','清單：總數 3、最近加入的在最上面 '+m.rows);
ok(m.nw===1&&m.story,'清單有 NEW 標示和分享清單圖按鈕');
await p.click('#mord [data-mo="ann"]');await W(200);ok((await p.evaluate(()=>[...document.querySelectorAll('#pan .mname')].map(e=>e.dataset.mopen).join()))==='27-1,27-3,27-40','切換成公布順序');
await p.click('#pan [data-munfav="27-3"]');await W(300);
m=await p.evaluate(()=>({h:document.querySelector('#pan .mine h2').textContent,favs:localStorage.mp26favs,btn:document.querySelector('#mine27').textContent,card:document.querySelector('.card[data-id="27-3"]').classList.contains('on')}));
ok(m.h.includes('2')&&!m.favs.includes('27-3')&&m.btn.includes('2')&&!m.card,'在清單取消：總數、卡片、工具列一起更新');
await p.click('#pan [data-mopen="27-40"]');await W(400);ok(await p.evaluate(()=>!!document.querySelector('#pan #pback')&&document.querySelector('#pan .cv-n').textContent.includes('Suming')),'點團名開試聽，有「← 我的想看」');
await p.click('#pback');await W(300);ok(await p.evaluate(()=>!!document.querySelector('#pan .mine')),'可以回到清單');
ok(p.errs.length===0,'想看清單沒有 JS 錯誤 '+p.errs.join('|'));await p.close();

// ---------- 上次來之後新公布（P1-7 站內提醒）
p=await page({});ok(await p.evaluate(n=>!document.querySelector('.since')&&JSON.parse(localStorage.mp26seenN)===n,D.n),'第一次來：不提醒，記下目前卡司');await p.close();
p=await page({ls:{mp26seenN:40}});
ok(await p.evaluate(n=>document.querySelector('.since b')?.textContent.includes(`新公布 ${n} 組`),D.n-40),`上次看到 27-40：提醒新公布 ${D.n-40} 組`);
await p.click('#sinceSee');await W(300);
let sc=await p.evaluate(()=>({ids:[...document.querySelectorAll('#cards27 .card')].map(c=>c.dataset.id),seen:JSON.parse(localStorage.mp26seenN),banner:!!document.querySelector('.since'),chip:document.querySelector('#fch27 [data-f="since"]').getAttribute('aria-pressed')}));
ok(sc.ids.length===D.n-40&&sc.ids.every(id=>+id.slice(3)>40)&&sc.chip==='true','「看新公布的」只列新團 '+sc.ids.length);
ok(sc.seen===D.n&&!sc.banner,'看過後不再提醒');
await p.close();p=await page({ls:{mp26seenN:40}});await p.click('#sinceBlind');await W(500);
ok(await p.evaluate(()=>{const s=JSON.parse(localStorage.mp26seenN||'0');return !!document.querySelector('.blind')&&s>40}),'「盲聽新團」進盲聽');
await p.click('#blwant').catch(()=>{});await W(400);
const rv=await p.evaluate(()=>JSON.parse(localStorage.mp26seen||'[]'));ok(rv.length===1&&+rv[0].slice(3)>40,'盲聽先放新團 '+rv);
ok(p.errs.length===0,'新公布提醒沒有 JS 錯誤 '+p.errs.join('|'));await p.close();

// ---------- P2-13：盲聽剩餘數不含正在聽的、人數說明
p=await page({});await p.click('#goblind');await W(600);
ok((await p.$eval('#bhead',e=>e.textContent)).includes(`還有 ${D.blind-1} 團沒聽`),`盲聽第 1 團時顯示還有 ${D.blind-1} 團`);
await p.click('#blback');await W(300);await p.click('#sort27s [data-s="crowd"]');await W(200);
ok((await p.$eval('.sortnote',e=>e.textContent)).includes('每人每團算一次'),'擁擠排序說明人數怎麼算');
await p.evaluate(()=>window.MP.setCounts({'27-1':3}));await W(200);ok(/\d\d:\d\d 更新/.test(await p.$eval('#cntat',e=>e.textContent)),'顯示人數更新時間');
await p.close();

// ---------- 我的大港回顧（P1-5）
p=await page({ls:{mp26favs:['27-1'],mp26bstat:{h:['27-1','27-2','27-5'],w:['27-1']}}});
await p.click('#mine27');await W(300);await p.click('#mkrecap');await W(2500);
ok(await p.evaluate(()=>document.querySelector('#pan h2')?.textContent.includes('我的大港回顧')&&document.querySelector('#pan img.story')?.naturalHeight===1920),'產生回顧圖 1080×1920');
await p.close();
p=await page({});await p.click('#goblind');await W(800);await p.evaluate(()=>document.querySelector('#blwant')?.click());await W(400);
ok(await p.evaluate(()=>{const b=JSON.parse(localStorage.mp26bstat||'{}');return b.h?.length===1&&b.w?.length===1}),'盲聽結果累計到回顧用的紀錄');
await p.evaluate(()=>document.querySelector('#blnext')?.click());await W(400);await p.evaluate(()=>document.querySelector('#blskip')?.click());await W(400);
ok(await p.evaluate(()=>{const b=JSON.parse(localStorage.mp26bstat);return b.h.length===2&&b.w.length===1}),'跳過的也算聽過、不算想看');
ok(p.errs.length===0,'回顧沒有 JS 錯誤 '+p.errs.join('|'));await p.close();

// ---------- 朋友想看比對（P1-9）
p=await page({ls:{mp26favs:['27-1','27-3','27-40','27-12'],mp26name:'小明'}});
const vs=await p.evaluate(()=>encFav());await p.close();
p=await page({ls:{mp26favs:['27-1','27-2']}});await p.goto(U+'?c#vs='+encodeURIComponent('小明')+'~'+vs);await W(1000);
let cp=await p.evaluate(()=>({h:document.querySelector('#pan .mine h2')?.textContent,hs:[...document.querySelectorAll('#pan .mine h3')].map(e=>e.textContent),hash:location.hash}));
ok(cp.h==='和 小明 比對想看'&&cp.hs[0].includes('一起想看 1')&&cp.hs[1].includes('只有 小明 想看 3')&&cp.hs[2].includes('只有你想看 1'),'打開比對連結：一起 1、對方 3、自己 1 '+cp.hs.join('/'));
ok(cp.hash===''&&!/vs=/.test(await p.evaluate(()=>location.href)),'比對資料讀完就從網址拿掉');
await p.click('#pan [data-cmpfav="27-40"]');await W(300);ok(await p.evaluate(()=>JSON.parse(localStorage.mp26favs).includes('27-40')&&document.querySelector('#pan .mine h3').textContent.includes('一起想看 2')),'單團加入想看後重算');
await p.click('#pan [data-mopen="27-3"]');await W(300);ok((await p.$eval('#pback',e=>e.textContent)).includes('比對結果'),'從比對點團名，返回鍵回比對');
await p.click('#pback');await W(300);await p.click('#cmpall');await W(300);
ok(await p.evaluate(()=>['27-1','27-3','27-40','27-12'].every(i=>JSON.parse(localStorage.mp26favs).includes(i))),'全部加入我的想看');
await p.close();
p=await page({});await p.goto(U+'?c#vs=x~!!!');await W(600);ok(await p.evaluate(()=>!document.querySelector('#pan .mine')),'壞掉的比對連結不會出錯');
ok(p.errs.length===0,'比對沒有 JS 錯誤 '+p.errs.join('|'));await p.close();

// ---------- 許願池（P1-8）
p=await page({});await p.click('#wish27');await W(300);
const wsub=async v=>{await p.evaluate(()=>{document.querySelector('#wishin').value=''});await p.type('#wishin',v);await p.evaluate(()=>document.querySelector('#wishf').requestSubmit());await W(300)};
await wsub('落日飛車');ok(await p.evaluate(()=>JSON.parse(localStorage.mp26wish).length===1&&document.querySelector('#pan .mlist').textContent.includes('落日飛車')),'許願後出現在清單');
await wsub(' 落日 飛車 ');ok(await p.evaluate(()=>JSON.parse(localStorage.mp26wish).length===1),'同一團（空白不同）不能重複許');
await wsub('the hu');ok(await p.evaluate(()=>JSON.parse(localStorage.mp26wish).length===1&&document.querySelector('#pan .cv-n')?.textContent.includes('The HU')),'已公布的團：不收、直接打開卡片');
await p.click('#pclose');await W(400);await p.click('#wish27');await W(300);await wsub('banana');ok(await p.evaluate(()=>JSON.parse(localStorage.mp26wish).length===2),'banana 不會被當成已公布的 ana');
await wsub('洪榮宏');ok(await p.evaluate(()=>JSON.parse(localStorage.mp26wish).length===2),'已公布的嘉賓名也認得');
await p.close();
p=await page({ls:{mp26wish:[{n:'suming',k:'suming',t:1},{n:'草東沒有派對',k:'草東沒有派對',t:2}]}});
ok(await p.evaluate(()=>document.querySelector('.since.wish')?.textContent.includes('Suming 舒米恩')),'公布的團對到願望：提示許願成真');
await p.click('#wishok');await W(300);ok(await p.evaluate(()=>!document.querySelector('.since.wish')&&JSON.parse(localStorage.mp26wish)[0].seen===1),'知道了之後不再提示');
await p.click('#wish27');await W(300);ok(await p.evaluate(()=>document.querySelector('#pan [data-mopen="27-40"]')?.textContent.includes('來了')&&document.querySelector('#pan .mlist').textContent.includes('等公布')),'許願池標出成真和等公布');
await p.click('#pan [data-mopen="27-40"]');await W(300);ok((await p.$eval('#pback',e=>e.textContent)).includes('許願池'),'從許願池看卡片，返回回許願池');
await p.click('#pback');await W(300);await p.click('#pan [data-wdel="草東沒有派對"]');await W(200);ok(await p.evaluate(()=>JSON.parse(localStorage.mp26wish).length===1),'可以移除願望');
ok(p.errs.length===0,'許願池沒有 JS 錯誤 '+p.errs.join('|'));await p.close();

// ---------- 2027 時間表（還沒公布時藏起來；?demo27 用假資料演練；錯的行會被抓出來）
p=await page({});
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('[data-d="27-0320"]')).display==='none'),'時間表還沒公布：3/20、3/21 分頁藏起來');
await p.close();
{const q=await b.newPage();await q.setViewport({width:390,height:900});q.errs=[];q.warns=[];q.on('pageerror',e=>q.errs.push(e.message));q.on('console',m=>/^warn/.test(m.type())&&q.warns.push(m.text()));
 await blockFirebase(q);await fresh({ls:{mp26favs:['27-1','27-2','27-3','27-30']}})(q);await q.goto(U+'?demo27');await W(1200);
 ok(!q.warns.some(t=>t.includes('時間表有誤')),'示範時間表沒有格式錯誤');
 ok(await q.evaluate(()=>!!document.querySelector('.demo27')&&getComputedStyle(document.querySelector('[data-d="27-0320"]')).display!=='none'),'示範模式：有假資料橫幅、出現 3/20 分頁');
 await q.click('[data-d="27-0320"]');await W(300);
 const g=await q.evaluate(()=>({blocks:document.querySelectorAll('#grid .b').length,on:[...document.querySelectorAll('#grid .b.on')].map(e=>e.dataset.id).sort().join(),hd:document.querySelector('#grid .hd.tm').textContent}));
 ok(g.blocks===Math.ceil(D.n/2)&&g.on==='27-1,27-2,27-3'&&g.hd.includes('3/20'),'3/20 時間表：'+g.blocks+' 場，想看的團自動標記 '+g.on);
 await q.click('#views [data-v="plan"]');await W(300);
 const pl=await q.evaluate(()=>({names:[...document.querySelectorAll('.plan .it h3')].map(e=>e.textContent),walk:[...document.querySelectorAll('.plan .mv')].map(e=>e.textContent)}));
 ok(pl.names.length===3&&pl.names[0].includes('The HU'),'我的行程照時間排 '+pl.names.join(' / '));
 ok(pl.walk.length===2&&pl.walk.every(t=>/約 \d+ 公尺、走 \d+ 分/.test(t)),'每段移動顯示距離和步行分鐘');
 await q.click('[data-d="27-0321"]');await W(300);ok((await q.evaluate(()=>document.querySelectorAll('.plan .it h3').length))===1,'3/21 行程只有當天想看的團');
 await q.click('[data-d="2027"]');await W(300);await q.click('#mine27');await W(300);
 ok(await q.evaluate(()=>document.querySelector('#pan .mname[data-mopen="27-1"] small').textContent.includes('3/20 六 12:30')&&!!document.querySelector('#pan [data-goplan="27-0320"]')),'想看清單顯示演出時間和「我的行程」按鈕');
 await q.click('#pan [data-mopen="27-1"]');await W(300);ok((await q.$eval('#pan .cv-t',e=>e.textContent)).includes('南霸天'),'抽屜顯示演出時間和舞台');
 await q.click('#pclose');await W(400);await q.click('[data-d="27-0320"]');await W(300);await q.click('#views [data-v="plan"]');await W(300);await q.evaluate(()=>document.querySelector('#mkplanimg').click());await W(2500);
 ok(await q.evaluate(()=>document.querySelector('#pan h2')?.textContent.includes('我的趕場行程')&&document.querySelector('#pan img.story')?.naturalWidth===1080),'產生行程圖');
 ok(q.errs.length===0,'時間表沒有 JS 錯誤 '+q.errs.join('|'));await q.close()}
{const q=await b.newPage();q.warns=[];q.on('console',m=>/^warn/.test(m.type())&&q.warns.push(m.text()));
 const bad='"27-0320":`南霸天|12:30|13:10|27-1\n不存在|13:00|13:40|27-2\n海龍王|14:00|13:00|27-3\n海龍王|15:00|15:40|27-999\n南霸天|12:50|13:30|27-4\n女神龍|16:00|16:40|27-1`';
 await q.setRequestInterception(true);
 q.on('request',r=>{if(/gstatic|firestore|firebase|identitytoolkit|securetoken/.test(r.url()))return r.abort();if(r.url().endsWith('/index.html'))return r.respond({contentType:'text/html; charset=utf-8',body:require('fs').readFileSync(require('path').join(__dirname,'../index.html'),'utf8').replace('"27-0320":``',bad)});r.continue()});
 await q.goto(U);await W(800);const w=q.warns.join('\n');
 ok(['沒有「不存在」這個舞台','時間不對 14:00–13:00','找不到卡司 27-999','時間重疊','重複出現'].every(t=>w.includes(t)),'時間表錯誤會被抓出來（舞台、時間、編號、重疊、重複）');
 ok(await q.evaluate(()=>getComputedStyle(document.querySelector('[data-d="27-0320"]')).display!=='none'),'正確的行照常顯示');await q.close()}

// ---------- 隱私頁、回報入口
p=await page({});
await p.click('#privbtn');await W(400);
ok(await p.evaluate(()=>document.querySelector('#pan.v .priv')?.innerText.includes('GPS')),'頁尾「隱私與資料」打開說明');
await p.click('#pclose');await W(500);
await p.click('.card[data-id="27-12"] .cov');await W(400);
ok(await p.evaluate(()=>!!document.querySelector('#pan.v #rep')&&document.querySelector('#repsend').disabled),'抽屜有「資料有誤？」且沒選類型不能送');
await p.evaluate(()=>{document.querySelector('#rep').open=true});await p.click('#rep input[value="tag"]');
await p.click('#repsend');await W(300);
ok((await p.$eval('#toast',e=>e.textContent)).includes('連不到'),'連不到伺服器時回報有提示');
await p.screenshot({path:process.env.SHOT||'/dev/null'}).catch(()=>{});
ok(p.errs.length===0,'隱私／回報沒有 JS 錯誤 '+p.errs.join('|'));
// ---------- 離線（最後跑：會關掉本機伺服器）。?sw 才註冊 service worker，?nofb 不接 Firebase
{const q=await b.newPage();await q.setViewport({width:390,height:900});q.errs=[];q.on('pageerror',e=>q.errs.push(e.message));
 await fresh({ls:{mp26favs:['27-1','27-12']}})(q);
 const UO=U+'?sw&nofb&demo27';await q.goto(UO);
 ok(await q.evaluate(async()=>{const r=await navigator.serviceWorker.ready;return !!r.active}),'service worker 啟用');
 await q.reload();await W(1500);
 ok(await q.evaluate(()=>!!navigator.serviceWorker.controller),'網頁由 service worker 接管');
 ok(await q.evaluate(()=>!!document.querySelector('link[rel=manifest]')&&fetch('manifest.webmanifest').then(r=>r.json()).then(j=>j.icons.length===2&&j.display==='standalone')),'manifest 可讀、有 icon、可加到主畫面');
 srv.closeAllConnections&&srv.closeAllConnections();await new Promise(r=>srv.close(r));await q.setOfflineMode(true);
 await q.reload();await W(1500);
 const o=await q.evaluate(()=>({cards:document.querySelectorAll('#cards27 .card').length,bar:!document.querySelector('#offbar').hidden,on:document.querySelector('.card[data-id="27-1"]').classList.contains('on')}));
 ok(o.cards===D.n&&o.bar&&o.on,`離線重新整理：${o.cards} 張卡、離線提示、想看還在`);
 await q.click('.card[data-id="27-12"] .cov');await W(300);ok((await q.$eval('#pan',e=>e.textContent)).includes('離線中，連上網路才能試聽'),'離線時抽屜說明不能試聽');
 await q.click('#pclose');await W(400);await q.click('[data-d="27-0320"]');await W(300);await q.click('#views [data-v="plan"]');await W(300);
 ok((await q.evaluate(()=>document.querySelectorAll('.plan .it h3').length))===2&&await q.evaluate(()=>!!document.querySelector('.mapbox svg')),'離線時時間表、行程、舞台圖照常可用');
 ok(q.errs.length===0,'離線沒有 JS 錯誤 '+q.errs.join('|'));await q.close()}
console.log(`\n${pass} 通過，${fail} 失敗`);await b.close();if(srv.listening)srv.close();process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
