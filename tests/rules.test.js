// Firestore 規則測試：在本機模擬器上跑 ../firestore.rules，不碰線上資料。
// 執行：cd tests && npm run rules      （需要 Java 25，見 emu.js）
const fs=require('fs'),path=require('path');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const {doc,getDoc,setDoc,deleteDoc,updateDoc,addDoc,collection,getDocs,writeBatch,increment,serverTimestamp,setLogLevel}=require('firebase/firestore');setLogLevel('silent');
const emu=require('./emu');
let pass=0,fail=0;
async function t(name,fn){try{await fn();pass++;console.log('PASS '+name)}catch(e){fail++;console.log('FAIL '+name+' — '+(e.message||e).split('\n')[0])}}
const like=(db,uid,k,d)=>{const b=writeBatch(db),m=doc(db,'marks',uid+'_'+k);d>0?b.set(m,{k}):b.delete(m);b.set(doc(db,'stats','counts'),{[k]:increment(d),_k:k},{merge:true});return b.commit()};
const ST={f:[],keep:[],pace:1,t:1};
const MEM={name:'阿明',c:1,f:[],keep:[],pace:1,ck:-1,ckt:0,t:1};

(async()=>{
const stop=await emu.start();
const env=await initializeTestEnvironment({projectId:'mega-a9c1c',firestore:{host:'127.0.0.1',port:8180,rules:fs.readFileSync(path.join(__dirname,'../firestore.rules'),'utf8')}});
await env.clearFirestore();
const A=env.authenticatedContext('alice').firestore(),B=env.authenticatedContext('bob').firestore(),N=env.unauthenticatedContext().firestore();

// ---------- 想看人數 + marks
await t('人數任何人可讀',()=>assertSucceeds(getDoc(doc(N,'stats','counts'))));
await t('第一次想看 +1（建立人數文件）',()=>assertSucceeds(like(A,'alice','27-1',1)));
await t('同一人同一團不能再 +1',()=>assertFails(like(A,'alice','27-1',1)));
await t('另一人可以 +1',()=>assertSucceeds(like(B,'bob','27-1',1)));
await t('未登入不能改人數',()=>assertFails(setDoc(doc(N,'stats','counts'),{'27-2':increment(1),_k:'27-2'},{merge:true})));
await t('只改人數不建紀錄會被擋',()=>assertFails(setDoc(doc(A,'stats','counts'),{'27-2':increment(1),_k:'27-2'},{merge:true})));
await t('一次 +2 會被擋',async()=>{const b=writeBatch(A);b.set(doc(A,'marks','alice_27-3'),{k:'27-3'});b.set(doc(A,'stats','counts'),{'27-3':increment(2),_k:'27-3'},{merge:true});await assertFails(b.commit())});
await t('不能順便改別團',async()=>{const b=writeBatch(A);b.set(doc(A,'marks','alice_27-4'),{k:'27-4'});b.set(doc(A,'stats','counts'),{'27-4':increment(1),'27-5':increment(1),_k:'27-4'},{merge:true});await assertFails(b.commit())});
await t('不能冒用別人的紀錄',async()=>{const b=writeBatch(A);b.set(doc(A,'marks','bob_27-6'),{k:'27-6'});b.set(doc(A,'stats','counts'),{'27-6':increment(1),_k:'27-6'},{merge:true});await assertFails(b.commit())});
await t('格式不對的場次會被擋',()=>assertFails(like(A,'alice','hack',1)));
await t('取消想看 -1',()=>assertSucceeds(like(A,'alice','27-1',-1)));
await t('沒按過不能 -1',()=>assertFails(like(A,'alice','27-1',-1)));
await t('不能刪別人的紀錄來扣人數',()=>assertFails(like(A,'bob','27-1',-1)));
await t('2026 場次格式也能按',()=>assertSucceeds(like(A,'alice','0321-3-1530',1)));
await t('人數正確（27-1 剩 bob 1 人）',async()=>{let v;await env.withSecurityRulesDisabled(async c=>{v=(await getDoc(doc(c.firestore(),'stats','counts'))).data()['27-1']});if(v!==1)throw new Error('27-1='+v)});
await t('讀得到自己的紀錄',()=>assertSucceeds(getDoc(doc(B,'marks','bob_27-1'))));
await t('讀不到別人的紀錄',()=>assertFails(getDoc(doc(A,'marks','bob_27-1'))));
await t('不能列出所有紀錄',()=>assertFails(getDocs(collection(A,'marks'))));
await t('紀錄不能修改',()=>assertFails(updateDoc(doc(B,'marks','bob_27-1'),{k:'27-1'})));

// ---------- 發現量測
await t('量測可以 +1',()=>assertSucceeds(setDoc(doc(N,'stats','disc'),{'op-27-1':increment(1),_k:'op-27-1'},{merge:true})));
await t('量測不能 +5',()=>assertFails(setDoc(doc(N,'stats','disc'),{'op-27-1':increment(5),_k:'op-27-1'},{merge:true})));
await t('量測不能用奇怪的名稱',()=>assertFails(setDoc(doc(N,'stats','disc'),{'xx-27-1':increment(1),_k:'xx-27-1'},{merge:true})));
await t('量測前端讀不到',()=>assertFails(getDoc(doc(N,'stats','disc'))));

// ---------- 存檔碼 / Google 存檔
await t('8 碼存檔可以寫',()=>assertSucceeds(setDoc(doc(N,'saves','K7PQ2XMB'),ST)));
await t('舊 6 碼存檔還能讀',async()=>{await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'saves','K7PQ2X'),ST));await assertSucceeds(getDoc(doc(N,'saves','K7PQ2X')))});
await t('7 碼不行',()=>assertFails(setDoc(doc(N,'saves','K7PQ2XM'),ST)));
await t('存檔不能夾帶其他欄位',()=>assertFails(setDoc(doc(N,'saves','K7PQ2XMC'),{...ST,x:1})));
await t('存檔不能列出',()=>assertFails(getDocs(collection(N,'saves'))));
await t('存檔不能刪',()=>assertFails(deleteDoc(doc(N,'saves','K7PQ2XMB'))));
await t('Google 存檔本人可寫可讀',async()=>{await assertSucceeds(setDoc(doc(A,'users','alice'),ST));await assertSucceeds(getDoc(doc(A,'users','alice')))});
await t('別人的 Google 存檔讀不到',()=>assertFails(getDoc(doc(B,'users','alice'))));

// ---------- 揪團
await t('建團',()=>assertSucceeds(setDoc(doc(A,'groups','ABCDEF'),{t:1})));
await t('未登入不能建團',()=>assertFails(setDoc(doc(N,'groups','ABCDEG'),{t:1})));
await t('團主加入自己',()=>assertSucceeds(setDoc(doc(A,'groups','ABCDEF','members','alice'),MEM)));
await t('還沒加入看不到團員',()=>assertFails(getDocs(collection(B,'groups','ABCDEF','members'))));
await t('不能替別人寫團員資料',()=>assertFails(setDoc(doc(B,'groups','ABCDEF','members','alice'),MEM)));
await t('加入後看得到團員',async()=>{await assertSucceeds(setDoc(doc(B,'groups','ABCDEF','members','bob'),{...MEM,name:'小B',la:22.6,lo:120.3,ga:10,gt:1}));await assertSucceeds(getDocs(collection(B,'groups','ABCDEF','members')))});
await t('名字超過 16 字會被擋',()=>assertFails(setDoc(doc(B,'groups','ABCDEF','members','bob'),{...MEM,name:'一二三四五六七八九十一二三四五六七'})));
await t('不存在的團不能加入',()=>assertFails(setDoc(doc(B,'groups','ZZZZZZ','members','bob'),MEM)));
await t('自己可以退團',()=>assertSucceeds(deleteDoc(doc(B,'groups','ABCDEF','members','bob'))));

// ---------- 資料有誤回報
const R={k:'27-12',t:'sp',m:'不是這團'};
await t('登入後可以回報',()=>assertSucceeds(addDoc(collection(A,'reports'),{...R,at:serverTimestamp()})));
await t('未登入不能回報',()=>assertFails(addDoc(collection(N,'reports'),{...R,at:serverTimestamp()})));
await t('回報讀不到',()=>assertFails(getDocs(collection(A,'reports'))));
await t('回報類型限定',()=>assertFails(addDoc(collection(A,'reports'),{...R,t:'spam',at:serverTimestamp()})));
await t('回報說明最多 200 字',()=>assertFails(addDoc(collection(A,'reports'),{...R,m:'字'.repeat(201),at:serverTimestamp()})));
await t('回報不能夾帶其他欄位',()=>assertFails(addDoc(collection(A,'reports'),{...R,x:1,at:serverTimestamp()})));
await t('回報時間不能自己填',()=>assertFails(addDoc(collection(A,'reports'),{...R,at:new Date(0)})));
await t('只能回報 2027 卡司',()=>assertFails(addDoc(collection(A,'reports'),{...R,k:'0321-3-1530',at:serverTimestamp()})));

// ---------- 許願池
const wish=(db,uid,key,n,cnt)=>{const b=writeBatch(db);b.set(doc(db,'wishes',uid+'_'+key),{n,at:serverTimestamp()});b.set(doc(db,'wu',uid),{n:cnt});return b.commit()};
await t('登入後可以許願',()=>assertSucceeds(wish(A,'alice','落日飛車','落日飛車',1)));
await t('同一團不能重複許願',()=>assertFails(wish(A,'alice','落日飛車','落日飛車',2)));
await t('許願要同時更新個人計數',()=>assertFails(setDoc(doc(A,'wishes','alice_草東'),{n:'草東',at:serverTimestamp()})));
await t('計數不能跳號',()=>assertFails(wish(A,'alice','草東','草東',5)));
await t('不能用別人的編號許願',()=>assertFails(wish(A,'bob','草東','草東',1)));
await t('未登入不能許願',()=>assertFails(setDoc(doc(N,'wishes','x_草東'),{n:'草東',at:serverTimestamp()})));
await t('團名最多 40 字',()=>assertFails(wish(A,'alice','長','字'.repeat(41),2)));
await t('不能夾帶其他欄位',async()=>{const b=writeBatch(A);b.set(doc(A,'wishes','alice_草東'),{n:'草東',at:serverTimestamp(),x:1});b.set(doc(A,'wu','alice'),{n:2});await assertFails(b.commit())});
await t('許願讀不到',()=>assertFails(getDocs(collection(A,'wishes'))));
await t('讀得到自己的計數',()=>assertSucceeds(getDoc(doc(A,'wu','alice'))));
await t('讀不到別人的計數',()=>assertFails(getDoc(doc(B,'wu','alice'))));
await t('許願不能刪',()=>assertFails(deleteDoc(doc(A,'wishes','alice_落日飛車'))));
await t('每人最多 20 個',async()=>{for(let i=2;i<=20;i++)await wish(A,'alice','團'+i,'團'+i,i);await assertFails(wish(A,'alice','團21','團21',21))});

await env.cleanup();stop();
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
