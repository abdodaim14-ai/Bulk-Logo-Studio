(()=>{
"use strict";
const $=id=>document.getElementById(id);
const APP_VERSION = "1.0.0";
function setupAndroidUpdates(){
 const cap=window.Capacitor;
 if(!cap || typeof cap.isNativePlatform!=="function" || !cap.isNativePlatform())return;
 const header=document.querySelector("header");
 if(!header)return;
 const panel=document.createElement("section");
 panel.className="update-panel";
 panel.innerHTML='<div class="update-copy"><b>تحديثات Bulk Logo Studio</b><span id="updateStatus">إصدارك الحالي '+APP_VERSION+' · بنفحص وجود تحديثات...</span></div><button type="button" id="checkUpdates">فحص التحديثات</button>';
 header.insertAdjacentElement("afterend",panel);
 const status=panel.querySelector("#updateStatus"),button=panel.querySelector("#checkUpdates");
 let busy=false,downloadUrl=null;
 const compare=(a,b)=>{const x=String(a).replace(/^v/,"").split(".").map(Number),y=String(b).replace(/^v/,"").split(".").map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0};
 async function check(){
  if(busy)return;busy=true;button.disabled=true;button.textContent="جاري الفحص...";
  try{
   const response=await fetch("https://api.github.com/repos/abdodaim14-ai/Bulk-Logo-Studio/releases/latest",{cache:"no-store",headers:{Accept:"application/vnd.github+json"}});
   if(!response.ok)throw new Error("Update server returned "+response.status);
   const release=await response.json(),latest=String(release.tag_name||"").replace(/^v/,"");
   if(!latest)throw new Error("Missing release version");
   if(compare(latest,APP_VERSION)<=0){downloadUrl=null;status.textContent="أنت تستخدم أحدث إصدار ("+APP_VERSION+").";button.textContent="فحص مرة أخرى";return}
   const apk=(release.assets||[]).find(a=>a.name==="Bulk-Logo-Studio-Android.apk");
   status.textContent="إصدار جديد متاح: "+latest+(release.name?" · "+release.name:"");
   downloadUrl=apk?.browser_download_url||release.html_url;
   button.textContent="تحميل التحديث";
   panel.classList.add("update-available");
   if(!apk)status.textContent+=" · افتح صفحة الإصدار لتنزيل APK.";
  }catch(err){status.textContent="لم نتمكن من فحص التحديثات. تحقق من الإنترنت وحاول مرة أخرى.";button.textContent="إعادة المحاولة";console.warn("Update check failed",err)}
  finally{busy=false;button.disabled=false}
 }
 button.addEventListener("click",()=>{if(downloadUrl){window.open(downloadUrl,"_blank");return}check()});
 check();
}

const s={images:[],logo:null,logoURL:null,index:0,results:[],drag:false,offset:{x:0,y:0},v:{size:22,opacity:85,rotation:0,margin:3,x:97,y:97}};
const canvas=$("preview"),ctx=canvas.getContext("2d");
const extras=document.createElement("section");
extras.className="panel logo-tools";
extras.innerHTML='<div class="panelhead"><div><label>إضافات احترافية</label><h3>تحسين الشعار والإعدادات</h3></div></div><label class="tool-toggle"><input id="removeBlack" type="checkbox"><span><b>إزالة الخلفية السوداء من الشعار</b><small>استخدمها فقط لو ملف PNG فيه مربع أسود فعليًا.</small></span></label><div class="control"><div><strong>قوة إزالة الأسود</strong><output id="blackToleranceOut">35</output></div><input id="blackTolerance" type="range" min="5" max="120" value="35"></div><div class="tool-actions"><button type="button" id="savePreset">حفظ إعداداتي</button><button type="button" id="resetPreset">استعادة الافتراضي</button></div><p class="note" id="logoDiagnostic">ارفع الشعار لفحص قناة الشفافية.</p>';
document.querySelector(".uploads").insertAdjacentElement("afterend",extras);
const toolStyle=document.createElement("style");
toolStyle.textContent='.logo-tools{margin:14px 0}.tool-toggle{display:flex;gap:12px;align-items:center;padding:12px 0;cursor:pointer}.tool-toggle input{width:19px;height:19px;accent-color:#d6ad62}.tool-toggle span{display:grid;gap:3px}.tool-toggle b{font-size:11px}.tool-toggle small{font-size:9px;color:#9699a2}.tool-actions{display:flex;gap:8px;flex-wrap:wrap}.tool-actions button{background:#211e18;border:1px solid #705a37;color:#f0d49b;border-radius:8px;padding:9px 13px;font:700 10px Cairo,Tahoma,sans-serif}.logo-tools .control{max-width:560px}';
document.head.append(toolStyle);
function readLogo(){
 if(!s.logoURL)return Promise.reject(new Error("لا يوجد شعار"));
 return load(s.logoURL).then(im=>{
  if(!$("removeBlack").checked)return im;
  const c=document.createElement("canvas"),g=c.getContext("2d",{willReadFrequently:true});
  c.width=im.naturalWidth;c.height=im.naturalHeight;g.drawImage(im,0,0);
  const d=g.getImageData(0,0,c.width,c.height),px=d.data,t=Number($("blackTolerance").value);
  for(let i=0;i<px.length;i+=4){
   const brightness=Math.max(px[i],px[i+1],px[i+2]);
   if(brightness<=t)px[i+3]=0;
   else if(brightness<t+28)px[i+3]=Math.round(px[i+3]*(brightness-t)/28);
  }
  g.putImageData(d,0,0);return c;
 });
}
function inspectLogo(im){
 const c=document.createElement("canvas"),g=c.getContext("2d",{willReadFrequently:true});
 c.width=Math.min(160,im.naturalWidth);c.height=Math.min(160,im.naturalHeight);
 g.drawImage(im,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height).data;
 let transparent=0,total=d.length/4,darkCorners=0;
 for(let i=3;i<d.length;i+=4)if(d[i]<250)transparent++;
 const pts=[[0,0],[c.width-1,0],[0,c.height-1],[c.width-1,c.height-1]];
 for(const [x,y] of pts){const i=(y*c.width+x)*4;if(d[i+3]>200&&Math.max(d[i],d[i+1],d[i+2])<45)darkCorners++}
 const el=$("logoDiagnostic");
 if(transparent>total*.01)el.textContent="تم الفحص: الشعار يحتوي على شفافية فعلية، وسيتم الحفاظ عليها.";
 else if(darkCorners>=2)el.textContent="تنبيه: زوايا الشعار سوداء وغير شفافة. فعّل إزالة الخلفية السوداء لو المربع الأسود مش جزءًا من التصميم.";
 else el.textContent="الملف لا يحتوي على مناطق شفافة واضحة. لو له خلفية غير مرغوبة، استخدم أداة إزالة الأسود أو ارفع PNG شفافًا.";
}

const keys=["size","opacity","rotation","margin","x","y"];
const out={size:"sizeOut",opacity:"opacityOut",rotation:"rotationOut",margin:"marginOut",x:"xOut",y:"yOut"};
const units=k=>k==="rotation"?"°":"%";
const supported=new Set(["png","jpg","jpeg","webp","gif","bmp","avif","svg","tif","tiff"]);
const extOf=name=>(name.split(".").pop()||"").toLowerCase();
const baseName=name=>{const i=name.lastIndexOf(".");return i>0?name.slice(0,i):name};
const objectURL=f=>URL.createObjectURL(f);
const load=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error("المتصفح لم يستطع قراءة الصورة"));im.src=src});
const status=msg=>{const el=$("uploadStatus");if(el)el.textContent=msg};
function sync(){keys.forEach(k=>{$(k).value=s.v[k];$(out[k]).textContent=Math.round(s.v[k])+units(k)})}
function current(){return s.images[s.index]}
function summary(){
 $("filebar").hidden=!s.images.length;
 $("filecount").textContent=s.images.length+" صورة مختارة";
 $("apply").disabled=!(s.images.length&&s.logoURL);
 if(!s.images.length){$("counter").textContent="0 / 0";$("filename").textContent="لا توجد صورة محددة"}
}
async function draw(){
 const item=current();
 if(!item){canvas.hidden=true;$("empty").hidden=false;$("tip").hidden=true;return}
 try{
  const im=await load(item.url);
  const scale=Math.min(Math.max(1,$("stage").clientWidth-24)/im.naturalWidth,Math.max(1,$("stage").clientHeight-24)/im.naturalHeight,1);
  canvas.width=Math.max(1,Math.round(im.naturalWidth*scale));canvas.height=Math.max(1,Math.round(im.naturalHeight*scale));
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);
  if(s.logoURL){
   const logo=await readLogo(),lw=logo.naturalWidth||logo.width,lh=logo.naturalHeight||logo.height,w=canvas.width*s.v.size/100,h=w*lh/lw;
   ctx.save();ctx.globalAlpha=s.v.opacity/100;ctx.translate(canvas.width*s.v.x/100,canvas.height*s.v.y/100);ctx.rotate(s.v.rotation*Math.PI/180);ctx.drawImage(logo,-w/2,-h/2,w,h);ctx.restore();
  }
  canvas.hidden=false;$("empty").hidden=true;$("tip").hidden=!s.logoURL;
  $("filename").textContent=item.file.name;$("counter").textContent=(s.index+1)+" / "+s.images.length;
  $("prev").disabled=s.index===0;$("next").disabled=s.index===s.images.length-1;
 }catch(err){console.error(err);status("تعذر عرض الصورة: "+item.file.name+"، جرّب JPG أو PNG أو WEBP")}
}
async function add(files){
 const list=Array.from(files||[]);if(!list.length)return;
 let added=0,skipped=0;const seen=new Set(s.images.map(x=>x.key));
 for(const file of list){
  const ext=extOf(file.name),mime=(file.type||"").toLowerCase();
  if(!(mime.startsWith("image/")||supported.has(ext))){skipped++;continue}
  const relativePath=file.webkitRelativePath||file.name,key=relativePath+"|"+file.size+"|"+file.lastModified;
  if(seen.has(key))continue;
  const src=objectURL(file);
  try{await load(src);s.images.push({file,url:src,relativePath,key});seen.add(key);added++}
  catch(err){URL.revokeObjectURL(src);skipped++;console.warn("Image decode failed",file.name,err)}
 }
 s.results.forEach(r=>URL.revokeObjectURL(r.url));s.results=[];s.index=0;
 render();summary();await draw();
 status(added?"اتضاف "+added+" صورة بنجاح"+(skipped?"، واتجاهلنا "+skipped+" ملف غير مدعوم":"")+".":"ما اتضافتش صور. الملفات المختارة غير مدعومة أو المتصفح مش قادر يقرأها. جرّب صورة JPG أو PNG عادية.");
}
function setLogo(file){
 if(!file)return;
 const ext=extOf(file.name),mime=(file.type||"").toLowerCase();
 if(!(mime.startsWith("image/")||supported.has(ext))){status("الملف المختار مش صورة معروفة. اختار PNG أو JPG أو WEBP.");return}
 const src=objectURL(file);
 load(src).then(im=>{
  if(s.logoURL)URL.revokeObjectURL(s.logoURL);
  s.logo=file;s.logoURL=src;inspectLogo(im);summary();draw();status("تمت إضافة الشعار: "+file.name);
 }).catch(err=>{URL.revokeObjectURL(src);console.error(err);status("المتصفح مش قادر يقرأ الشعار. حوّله إلى PNG أو JPG أو WEBP وجرب تاني.")});
}
$("images").addEventListener("change",e=>{add(e.target.files);e.target.value=""});
$("folder").addEventListener("change",e=>{add(e.target.files);e.target.value=""});
$("logo").addEventListener("change",e=>{setLogo(e.target.files&&e.target.files[0]);e.target.value=""});
$("removeBlack").addEventListener("change",()=>draw());
$("blackTolerance").addEventListener("input",e=>{$("blackToleranceOut").textContent=e.target.value;draw()});
$("savePreset").onclick=()=>{try{localStorage.setItem("bls-settings-v1",JSON.stringify(s.v));status("اتحفظت إعداداتك على الجهاز.");}catch(e){status("تعذر حفظ الإعدادات على هذا المتصفح.");}};
$("resetPreset").onclick=()=>{s.v={size:22,opacity:85,rotation:0,margin:3,x:97,y:97};sync();document.querySelectorAll("[data-pos]").forEach(b=>b.classList.toggle("selected",b.dataset.pos==="bottom-right"));draw();status("رجعنا الإعدادات الافتراضية.");};
try{const saved=localStorage.getItem("bls-settings-v1");if(saved){const v=JSON.parse(saved);keys.forEach(k=>{if(Number.isFinite(v[k]))s.v[k]=v[k]});sync();}}catch(e){}

function drop(el,fn){
 el.addEventListener("dragover",e=>{e.preventDefault();el.classList.add("drag")});
 el.addEventListener("dragleave",()=>el.classList.remove("drag"));
 el.addEventListener("drop",e=>{e.preventDefault();el.classList.remove("drag");fn(e.dataTransfer.files)});
}
drop($("imageDrop"),add);drop($("folderDrop"),add);drop($("logoDrop"),fs=>setLogo(fs&&fs[0]));
$("clear").onclick=()=>{s.images.forEach(x=>URL.revokeObjectURL(x.url));s.images=[];s.index=0;s.results.forEach(x=>URL.revokeObjectURL(x.url));s.results=[];render();summary();draw();status("تم مسح الصور من المشروع.")};
keys.forEach(k=>$(k).addEventListener("input",e=>{
 s.v[k]=Number(e.target.value);$(out[k]).textContent=Math.round(s.v[k])+units(k);
 if(k==="margin"){
  const active=document.querySelector("[data-pos].selected");
  if(active){const p=active.dataset.pos,m=s.v.margin;s.v.x=p.includes("right")?100-m:p.includes("left")?m:50;s.v.y=p.startsWith("top")?m:p.startsWith("bottom")?100-m:50;$("x").value=s.v.x;$("y").value=s.v.y;$("xOut").textContent=s.v.x+"%";$("yOut").textContent=s.v.y+"%"}
 }
 if(k==="x"||k==="y")document.querySelectorAll("[data-pos]").forEach(b=>b.classList.remove("selected"));
 draw();
}));
const positions={"top-right":[97,3],"top-center":[50,3],"top-left":[3,3],"middle-right":[97,50],"center":[50,50],"middle-left":[3,50],"bottom-right":[97,97],"bottom-center":[50,97],"bottom-left":[3,97]};
document.querySelectorAll("[data-pos]").forEach(b=>b.onclick=()=>{[s.v.x,s.v.y]=positions[b.dataset.pos];document.querySelectorAll("[data-pos]").forEach(x=>x.classList.toggle("selected",x===b));sync();draw()});
$("prev").onclick=()=>{s.index=Math.max(0,s.index-1);draw()};
$("next").onclick=()=>{s.index=Math.min(s.images.length-1,s.index+1);draw()};
function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*canvas.width,y:(e.clientY-r.top)/r.height*canvas.height}}
canvas.onpointerdown=e=>{if(!s.logoURL)return;s.drag=true;canvas.setPointerCapture(e.pointerId);const p=point(e);s.offset={x:p.x-canvas.width*s.v.x/100,y:p.y-canvas.height*s.v.y/100}};
canvas.onpointermove=e=>{if(!s.drag)return;const p=point(e);s.v.x=Math.max(0,Math.min(100,(p.x-s.offset.x)/canvas.width*100));s.v.y=Math.max(0,Math.min(100,(p.y-s.offset.y)/canvas.height*100));$("x").value=s.v.x;$("y").value=s.v.y;$("xOut").textContent=Math.round(s.v.x)+"%";$("yOut").textContent=Math.round(s.v.y)+"%";draw()};
canvas.onpointerup=canvas.onpointercancel=()=>s.drag=false;
async function make(item){
 const im=await load(item.url),logo=await readLogo(),logoW=logo.naturalWidth||logo.width,logoH=logo.naturalHeight||logo.height,c=document.createElement("canvas");
 c.width=im.naturalWidth;c.height=im.naturalHeight;
 const g=c.getContext("2d"),w=c.width*s.v.size/100,h=w*logoH/logoW;
 g.drawImage(im,0,0);g.save();g.globalAlpha=s.v.opacity/100;g.translate(c.width*s.v.x/100,c.height*s.v.y/100);g.rotate(s.v.rotation*Math.PI/180);g.drawImage(logo,-w/2,-h/2,w,h);g.restore();
 const type=item.file.type==="image/jpeg"||item.file.type==="image/jpg"?"image/jpeg":item.file.type==="image/webp"?"image/webp":"image/png";
 const blob=await new Promise(resolve=>c.toBlob(resolve,type,.94));if(!blob)throw new Error("تعذر تصدير الصورة");
 const ext=type==="image/jpeg"?"jpg":type==="image/webp"?"webp":"png",path=(item.relativePath||item.file.name);
 return{name:baseName(item.file.name)+"_watermarked."+ext,path:baseName(path)+"_watermarked."+ext,blob,url:objectURL(blob)};
}
$("apply").onclick=async()=>{
 const b=$("apply");b.disabled=true;b.textContent="جاري تجهيز الصور...";
 s.results.forEach(r=>URL.revokeObjectURL(r.url));s.results=[];render();$("progress").style.width="0%";
 for(let i=0;i<s.images.length;i++){
  try{s.results.push(await make(s.images[i]))}
  catch(err){console.error(err);status("تعذر تجهيز "+s.images[i].file.name+": "+err.message)}
  $("progress").style.width=((i+1)/s.images.length*100)+"%";render();
 }
 b.textContent="تطبيق على كل الصور　✦";b.disabled=!(s.images.length&&s.logoURL);
 status("انتهى التجهيز: "+s.results.length+" صورة جاهزة من "+s.images.length+".");
};
function render(){
 $("thumbs").innerHTML="";$("resultEmpty").hidden=!!s.results.length;
 s.results.forEach(r=>{const d=document.createElement("div");d.className="thumb";const im=document.createElement("img");im.src=r.url;const name=document.createElement("span");name.textContent=r.name;d.append(im,name);$("thumbs").append(d)});
 $("resultCount").textContent=s.results.length+" / "+s.images.length+" جاهز";$("download").disabled=!s.results.length;
}
$("download").onclick=async()=>{
 if(!window.JSZip){alert("مكتبة إنشاء ZIP لم يتم تحميلها. أعد تحميل الصفحة.");return}
 const b=$("download");b.disabled=true;b.textContent="جاري إنشاء ZIP...";
 try{const z=new JSZip();s.results.forEach(r=>z.file(r.path||r.name,r.blob));const blob=await z.generateAsync({type:"blob",compression:"DEFLATE"}),u=objectURL(blob),a=document.createElement("a");a.href=u;a.download="Bulk-Logo-Studio-Images.zip";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
 catch(err){console.error(err);alert("حصل خطأ أثناء إنشاء ملف الصور: "+err.message)}
 b.disabled=!s.results.length;b.textContent="↓　تنزيل كل الصور ZIP";
};
window.addEventListener("resize",draw);
sync();summary();render();setupAndroidUpdates();
})();