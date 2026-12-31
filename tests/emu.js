// 啟動本機 Firestore（8180）與 Auth（9099）模擬器，給 rules / e2e 測試用。不連線上資料。
// 需要 Java 25 以上：設 JAVA_HOME，或把 JDK 解壓到 ~/.cache/megaport-jdk/。
// Firestore 模擬器 jar 第一次可用 `npx firebase-tools setup:emulators:firestore` 下載到 ~/.cache/firebase/emulators/。
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os'),net=require('net');
const HOME=os.homedir();
function javaHome(){
  if(process.env.JAVA_HOME)return process.env.JAVA_HOME;
  const d=path.join(HOME,'.cache/megaport-jdk');
  for(const n of fs.existsSync(d)?fs.readdirSync(d):[]){const h=path.join(d,n,'Contents/Home');if(fs.existsSync(h))return h;const h2=path.join(d,n);if(fs.existsSync(path.join(h2,'bin/java')))return h2}
  throw new Error('找不到 Java 25：請設定 JAVA_HOME，或把 JDK 解壓到 ~/.cache/megaport-jdk/');
}
function jar(){
  const d=path.join(HOME,'.cache/firebase/emulators'),f=(fs.existsSync(d)?fs.readdirSync(d):[]).filter(n=>/^cloud-firestore-emulator.*\.jar$/.test(n)).sort().pop();
  if(!f)throw new Error('找不到 Firestore 模擬器：先跑 npx firebase-tools setup:emulators:firestore');
  return path.join(d,f);
}
const up=port=>new Promise(r=>{const s=net.connect(port,'127.0.0.1',()=>{s.end();r(true)});s.on('error',()=>r(false))});
async function waitPort(port,ms){const t=Date.now();while(Date.now()-t<ms){if(await up(port))return;await new Promise(r=>setTimeout(r,300))}throw new Error('模擬器沒起來：port '+port)}
async function start({auth=false}={}){
  const JH=javaHome(),env={...process.env,JAVA_HOME:JH,PATH:path.join(JH,'bin')+':'+process.env.PATH},kids=[];
  if(!(await up(8180)))kids.push(spawn(path.join(JH,'bin/java'),['-jar',jar(),'--host','127.0.0.1','--port','8180'],{env,stdio:'ignore'}));
  if(auth&&!(await up(9099)))kids.push(spawn('npx',['--yes','firebase-tools','emulators:start','--only','auth','--project','mega-a9c1c','--config','firebase.emu.json'],{env,stdio:'ignore',cwd:__dirname,detached:true}));
  const stop=()=>kids.forEach(k=>{try{k.spawnargs[0]==='npx'?process.kill(-k.pid,'SIGINT'):k.kill()}catch(e){}});
  process.on('exit',stop);
  await waitPort(8180,60000);if(auth)await waitPort(9099,120000);
  return stop;
}
module.exports={start};
