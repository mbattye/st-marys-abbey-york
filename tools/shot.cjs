// node tools/shot.cjs out.png '[[t,[x,y,z],[lx,ly,lz],{opts}],...]' [query]
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');
const mime={'.js':'text/javascript','.html':'text/html','.webp':'image/webp','.png':'image/png','.json':'application/json','.woff2':'font/woff2','.css':'text/css','.mp4':'video/mp4'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1280,height:720}});
let logs=0;p.on('console',m=>{if(logs++>200)return;const t=m.text();if(/error|warn|no light/i.test(m.type()+t)&&!/GPU stall|swiftshader/i.test(t))logs+=60,console.log(m.type(),t.slice(0,700))});p.on('pageerror',e=>console.log('PAGEERR',e.message));
await p.goto('http://localhost:'+srv.address().port+'/dev.html?'+(process.argv[4]||''));await p.waitForFunction('window.ready',{timeout:170000,polling:300}).catch(e=>console.log('timeout'));
let i=0;for(const s of JSON.parse(process.argv[3])){const t0=Date.now();const r=await p.evaluate(s=>shot(...s),s);const d=await p.evaluate(()=>document.getElementById('c').toDataURL('image/jpeg',.9));const o=process.argv[2].replace('%',i++);fs.writeFileSync(o,Buffer.from(d.split(',')[1],'base64'));console.log(o,JSON.stringify(r),Date.now()-t0+'ms')}
await b.close();srv.close()})()
