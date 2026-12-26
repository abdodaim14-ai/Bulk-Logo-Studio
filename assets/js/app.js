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

const s={images:[],logo:null,logoURL:null,extraLogos:[],index:0,results:[],drag:false,offset:{x:0,y:0},v:{size:22,opacity:85,rotation:0,margin:3,x:97,y:97},text:{enabled:false,value:"",color:"#ffffff",size:4,opacity:85,x:50,y:94},export:{format:"auto",quality:94,prefix:"",suffix:"_watermarked"}};
const canvas=$("preview"),ctx=canvas.getContext("2d");
let previewRenderId=0;
const extras=document.createElement("section");
extras.className="panel logo-tools";
extras.innerHTML='<div class="panelhead"><div><label>إضافات احترافية</label><h3>تحسين الشعار والإعدادات</h3></div></div><label class="tool-toggle"><input id="removeBlack" type="checkbox"><span><b>إزالة الخلفية السوداء من الشعار</b><small>استخدمها فقط لو ملف PNG فيه مربع أسود فعليًا.</small></span></label><div class="control"><div><strong>قوة إزالة الأسود</strong><output id="blackToleranceOut">35</output></div><input id="blackTolerance" type="range" min="5" max="120" value="35"></div><div class="advanced-grid"><section class="advanced-card"><b>علامات مائية إضافية</b><small>أضف أكتر من شعار في الصورة، واضبط مكان وحجم كل واحد.</small><label class="mini-upload">＋ إضافة شعارات<input id="extraLogos" type="file" accept="image/*,.png,.jpg,.jpeg,.webp" multiple></label><div id="extraLogoList" class="extra-logo-list"></div></section><section class="advanced-card"><label class="tool-toggle"><input id="textEnabled" type="checkbox"><span><b>علامة مائية نصية</b><small>اسمك أو اسم صفحتك أو حقوق الصورة.</small></span></label><input id="watermarkText" class="text-field" type="text" maxlength="80" placeholder="اكتب النص اللي يظهر على الصور"><div class="inline-fields"><label>اللون<input id="textColor" type="color" value="#ffffff"></label><label>الحجم <output id="textSizeOut">4%</output><input id="textSize" type="range" min="1" max="12" value="4"></label><label>الشفافية <output id="textOpacityOut">85%</output><input id="textOpacity" type="range" min="5" max="100" value="85"></label></div><div class="inline-fields"><label>أفقي <output id="textXOut">50%</output><input id="textX" type="range" min="0" max="100" value="50"></label><label>رأسي <output id="textYOut">94%</output><input id="textY" type="range" min="0" max="100" value="94"></label></div></section><section class="advanced-card"><b>جودة وتنسيق التصدير</b><small>اختار صيغة الصور وجودة الحفظ.</small><label>صيغة الملف<select id="outputFormat" class="text-field"><option value="auto">تلقائي حسب الصورة الأصلية</option><option value="png">PNG بجودة كاملة</option><option value="jpeg">JPG مضغوط</option><option value="webp">WEBP بحجم أقل</option></select></label><label>جودة JPG / WEBP <output id="qualityOut">94%</output><input id="quality" type="range" min="40" max="100" value="94"></label><div class="inline-fields"><label>بادئة الاسم<input id="filePrefix" class="text-field" type="text" placeholder="مثلاً Abdo_"></label><label>نهاية الاسم<input id="fileSuffix" class="text-field" type="text" value="_watermarked"></label></div></section><section class="advanced-card"><b>حفظ واسترجاع المشروع</b><small>احفظ إعداداتك والشعارات لاستخدامها مرة تانية.</small><div class="tool-actions"><button type="button" id="exportProject">حفظ المشروع JSON</button><button type="button" id="importProjectButton">فتح مشروع</button><input id="importProject" type="file" accept="application/json,.json" hidden></div></section></div><div class="tool-actions"><button type="button" id="savePreset">حفظ إعداداتي</button><button type="button" id="resetPreset">استعادة الافتراضي</button></div><p class="note" id="logoDiagnostic">ارفع الشعار لفحص قناة الشفافية.</p>';
document.querySelector(".uploads").insertAdjacentElement("afterend",extras);
const toolStyle=document.createElement("style");
toolStyle.textContent='.logo-tools{margin:14px 0}.tool-toggle{display:flex;gap:12px;align-items:center;padding:12px 0;cursor:pointer}.tool-toggle input{width:19px;height:19px;accent-color:#d6ad62}.tool-toggle span{display:grid;gap:3px}.tool-toggle b{font-size:11px}.tool-toggle small{font-size:9px;color:#9699a2}.tool-actions{display:flex;gap:8px;flex-wrap:wrap}.tool-actions button,.mini-upload{background:#211e18;border:1px solid #705a37;color:#f0d49b;border-radius:8px;padding:9px 13px;font:700 10px Cairo,Tahoma,sans-serif}.logo-tools .control{max-width:560px}.advanced-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0}.advanced-card{min-width:0;padding:13px;border:1px solid #34312a;border-radius:11px;background:#141519;display:grid;gap:9px}.advanced-card>b{font-size:11px;color:#e7c987}.advanced-card>small{font-size:9px;color:#9699a2}.mini-upload{display:inline-flex;justify-content:center;cursor:pointer}.mini-upload input{display:none}.text-field{width:100%;min-width:0;padding:9px;border-radius:7px;border:1px solid #3b3c42;background:#0d0e12;color:#eee;font:10px Cairo,Tahoma,sans-serif}.inline-fields{display:flex;gap:9px;align-items:end}.inline-fields label,.advanced-card>label:not(.tool-toggle){display:grid;gap:5px;flex:1;min-width:0;font-size:9px;color:#bfc0c5}.inline-fields input[type=range],.advanced-card input[type=range]{width:100%}.extra-logo-list{display:grid;gap:8px}.extra-logo-item{padding:8px;border:1px solid #34312a;border-radius:8px;display:grid;gap:6px}.extra-logo-top{display:flex;justify-content:space-between;gap:8px;font-size:10px}.extra-logo-top button{border:0;background:transparent;color:#e89b83}.extra-logo-item label{display:grid;grid-template-columns:42px 1fr;align-items:center;gap:8px;font-size:9px;color:#aaa}.extra-logo-item input{width:100%}@media(max-width:650px){.advanced-grid{grid-template-columns:1fr}.inline-fields{flex-wrap:wrap}}';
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

function fileToDataURL(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)})}
function dataURLToFile(data,name){const [head,body]=data.split(",");const mime=(head.match(/data:([^;]+)/)||[])[1]||"image/png";const raw=atob(body),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return new File([bytes],name,{type:mime})}
function drawTextWatermark(g,w,h){if(!s.text.enabled||!s.text.value.trim())return;g.save();g.globalAlpha=s.text.opacity/100;g.fillStyle=s.text.color;g.textAlign="center";g.textBaseline="middle";g.font="700 "+Math.max(12,w*s.text.size/100)+"px Cairo, Arial, sans-serif";g.shadowColor="rgba(0,0,0,.45)";g.shadowBlur=Math.max(2,w*.004);g.fillText(s.text.value.slice(0,80),w*s.text.x/100,h*s.text.y/100,w*.92);g.restore()}
function renderExtraLogos(){const box=$("extraLogoList");if(!box)return;box.innerHTML="";s.extraLogos.forEach((layer,i)=>{const card=document.createElement("div");card.className="extra-logo-item";const top=document.createElement("div");top.className="extra-logo-top";const name=document.createElement("span");name.textContent=layer.file.name;const remove=document.createElement("button");remove.type="button";remove.textContent="حذف ×";remove.onclick=()=>{URL.revokeObjectURL(layer.url);s.extraLogos.splice(i,1);renderExtraLogos();draw()};top.append(name,remove);card.append(top);for(const [key,label,min,max] of [["size","الحجم",3,40],["opacity","الشفافية",5,100],["x","أفقي",0,100],["y","رأسي",0,100]]){const row=document.createElement("label");row.textContent=label;const input=document.createElement("input");input.type="range";input.min=min;input.max=max;input.value=layer[key];input.addEventListener("input",()=>{layer[key]=Number(input.value);draw()});row.append(input);card.append(row)}box.append(card)})}
async function addExtraLogos(files){for(const file of Array.from(files||[])){if(s.extraLogos.length>=8){status("الحد الأقصى 8 شعارات إضافية في المشروع الواحد.");break}if(!file.type.startsWith("image/"))continue;const url=objectURL(file);try{const image=await load(url),spots=[[8,8],[50,8],[92,8],[8,50],[92,50],[8,92],[50,92],[92,92]],[x,y]=spots[s.extraLogos.length]||[50,50];s.extraLogos.push({file,url,image,size:14,opacity:75,x,y,rotation:0})}catch(e){URL.revokeObjectURL(url)}}renderExtraLogos();draw()}
function syncAdvanced(){$("textEnabled").checked=s.text.enabled;$("watermarkText").value=s.text.value;$("textColor").value=s.text.color;$("textSize").value=s.text.size;$("textSizeOut").textContent=s.text.size+"%";$("textOpacity").value=s.text.opacity;$("textOpacityOut").textContent=s.text.opacity+"%";$("textX").value=s.text.x;$("textXOut").textContent=s.text.x+"%";$("textY").value=s.text.y;$("textYOut").textContent=s.text.y+"%";$("outputFormat").value=s.export.format;$("quality").value=s.export.quality;$("qualityOut").textContent=s.export.quality+"%";$("filePrefix").value=s.export.prefix;$("fileSuffix").value=s.export.suffix}
async function saveProject(){const project={format:"bulk-logo-studio-project",version:1,v:s.v,text:s.text,export:s.export,removeBlack:$("removeBlack").checked,blackTolerance:Number($("blackTolerance").value),logo:s.logo?{name:s.logo.name,data:await fileToDataURL(s.logo)}:null,extraLogos:await Promise.all(s.extraLogos.map(async x=>({name:x.file.name,data:await fileToDataURL(x.file),size:x.size,opacity:x.opacity,x:x.x,y:x.y,rotation:x.rotation})))};const blob=new Blob([JSON.stringify(project,null,2)],{type:"application/json"}),url=objectURL(blob),a=document.createElement("a");a.href=url;a.download="Bulk-Logo-Studio-Project.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status("تم حفظ المشروع وإعداداته والشعارات في ملف JSON.")}
async function loadProject(file){const project=JSON.parse(await file.text());if(project.format!=="bulk-logo-studio-project")throw new Error("ملف المشروع غير صالح");if(project.v)keys.forEach(k=>{if(Number.isFinite(project.v[k]))s.v[k]=project.v[k]});if(project.text)s.text={...s.text,...project.text};if(project.export)s.export={...s.export,...project.export};$("removeBlack").checked=!!project.removeBlack;$("blackTolerance").value=project.blackTolerance||35;$("blackToleranceOut").textContent=$("blackTolerance").value;if(s.logoURL)URL.revokeObjectURL(s.logoURL);s.logo=null;s.logoURL=null;if(project.logo?.data){s.logo=dataURLToFile(project.logo.data,project.logo.name||"logo.png");s.logoURL=objectURL(s.logo);const im=await load(s.logoURL);inspectLogo(im)}s.extraLogos.forEach(x=>URL.revokeObjectURL(x.url));s.extraLogos=[];for(const x of project.extraLogos||[]){const fileObj=dataURLToFile(x.data,x.name||"extra-logo.png"),url=objectURL(fileObj),image=await load(url);s.extraLogos.push({file:fileObj,url,image,size:x.size||14,opacity:x.opacity||75,x:x.x??50,y:x.y??50,rotation:x.rotation||0})}sync();syncAdvanced();renderExtraLogos();summary();draw();status("تم فتح المشروع واسترجاع إعداداته والشعارات. ارفع الصور وابدأ التصدير.")}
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
async function drawComposition(g,im){
 const w=im.naturalWidth,h=im.naturalHeight;
 g.clearRect(0,0,w,h);g.drawImage(im,0,0,w,h);
 if(s.logoURL){
  const logo=await readLogo(),lw=logo.naturalWidth||logo.width,lh=logo.naturalHeight||logo.height,dw=w*s.v.size/100,dh=dw*lh/lw;
  g.save();g.globalAlpha=s.v.opacity/100;g.translate(w*s.v.x/100,h*s.v.y/100);g.rotate(s.v.rotation*Math.PI/180);g.drawImage(logo,-dw/2,-dh/2,dw,dh);g.restore();
 }
 for(const layer of s.extraLogos){const li=layer.image,lw=li.naturalWidth||li.width,lh=li.naturalHeight||li.height,dw=w*layer.size/100,dh=dw*lh/lw;g.save();g.globalAlpha=layer.opacity/100;g.translate(w*layer.x/100,h*layer.y/100);g.rotate((layer.rotation||0)*Math.PI/180);g.drawImage(li,-dw/2,-dh/2,dw,dh);g.restore()}
 drawTextWatermark(g,w,h);
}
async function draw(){
 const item=current();
 if(!item){canvas.hidden=true;$("empty").hidden=false;$("tip").hidden=true;return}
 try{
  const im=await load(item.url);
  // Keep the preview canvas at the source image's native pixel dimensions.
  // CSS scales it for display; the underlying pixels match the export renderer.
  const renderId=++previewRenderId;
  canvas.width=im.naturalWidth;canvas.height=im.naturalHeight;
  await drawComposition(ctx,im);
  const previewType=getOutputType(item);
  if(previewType!=="image/png"){
   const quality=Math.max(.4,Math.min(1,s.export.quality/100));
   const encoded=await new Promise(resolve=>canvas.toBlob(resolve,previewType,quality));
   if(encoded&&renderId===previewRenderId&&item===current()){
    const previewUrl=objectURL(encoded);
    try{const finalLook=await load(previewUrl);if(renderId===previewRenderId){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(finalLook,0,0)}}finally{URL.revokeObjectURL(previewUrl)}
   }
  }
  if(renderId!==previewRenderId)return;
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
$("extraLogos").addEventListener("change",e=>{addExtraLogos(e.target.files);e.target.value=""});
$("textEnabled").addEventListener("change",e=>{s.text.enabled=e.target.checked;draw()});$("watermarkText").addEventListener("input",e=>{s.text.value=e.target.value;draw()});$("textColor").addEventListener("input",e=>{s.text.color=e.target.value;draw()});
for(const [id,key,outId] of [["textSize","size","textSizeOut"],["textOpacity","opacity","textOpacityOut"],["textX","x","textXOut"],["textY","y","textYOut"],["quality","quality","qualityOut"]])$(id).addEventListener("input",e=>{if(key==="quality")s.export.quality=Number(e.target.value);else s.text[key]=Number(e.target.value);$(outId).textContent=e.target.value+"%";draw()});
$("outputFormat").addEventListener("change",e=>{s.export.format=e.target.value});$("filePrefix").addEventListener("input",e=>{s.export.prefix=e.target.value});$("fileSuffix").addEventListener("input",e=>{s.export.suffix=e.target.value});$("exportProject").onclick=()=>saveProject().catch(e=>{console.error(e);status("تعذر حفظ المشروع: "+e.message)});$("importProjectButton").onclick=()=>$("importProject").click();$("importProject").addEventListener("change",e=>{const file=e.target.files?.[0];if(file)loadProject(file).catch(err=>{console.error(err);status("تعذر فتح المشروع: "+err.message)});e.target.value=""});
$("blackTolerance").addEventListener("input",e=>{$("blackToleranceOut").textContent=e.target.value;draw()});
$("savePreset").onclick=()=>{try{localStorage.setItem("bls-settings-v1",JSON.stringify({v:s.v,text:s.text,export:s.export}));status("اتحفظت إعداداتك على الجهاز.");}catch(e){status("تعذر حفظ الإعدادات على هذا المتصفح.");}};
$("resetPreset").onclick=()=>{s.v={size:22,opacity:85,rotation:0,margin:3,x:97,y:97};s.text={enabled:false,value:"",color:"#ffffff",size:4,opacity:85,x:50,y:94};s.export={format:"auto",quality:94,prefix:"",suffix:"_watermarked"};sync();syncAdvanced();document.querySelectorAll("[data-pos]").forEach(b=>b.classList.toggle("selected",b.dataset.pos==="bottom-right"));draw();status("رجعنا الإعدادات الافتراضية.");};
try{const saved=localStorage.getItem("bls-settings-v1");if(saved){const v=JSON.parse(saved),vals=v.v||v;keys.forEach(k=>{if(Number.isFinite(vals[k]))s.v[k]=vals[k]});if(v.text)s.text={...s.text,...v.text};if(v.export)s.export={...s.export,...v.export};sync();syncAdvanced();}}catch(e){}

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
function getOutputType(item){
 return s.export.format==="png"?"image/png":s.export.format==="jpeg"?"image/jpeg":s.export.format==="webp"?"image/webp":(item.file.type==="image/jpeg"||item.file.type==="image/jpg"?"image/jpeg":item.file.type==="image/webp"?"image/webp":"image/png");
}
async function make(item){
 const im=await load(item.url),c=document.createElement("canvas");
 c.width=im.naturalWidth;c.height=im.naturalHeight;
 const g=c.getContext("2d");
 await drawComposition(g,im);
 const type=getOutputType(item);
 const quality=Math.max(.4,Math.min(1,s.export.quality/100)),blob=await new Promise(resolve=>c.toBlob(resolve,type,quality));if(!blob)throw new Error("تعذر تصدير الصورة");
 const ext=type==="image/jpeg"?"jpg":type==="image/webp"?"webp":"png",path=(item.relativePath||item.file.name),slash=path.lastIndexOf("/"),folder=slash>=0?path.slice(0,slash+1):"",name=s.export.prefix+baseName(item.file.name)+s.export.suffix+"."+ext;
 return{name,path:folder+name,blob,url:objectURL(blob)};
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
function cleanFolderName(value){
 return String(value||"").trim().replace(/[\\/:*?"<>|]/g,"-").replace(/[. ]+$/,"").slice(0,80)||"Bulk-Logo-Studio-Images";
}
async function saveResultsToBrowserFolder(parent,folderName){
 const root=await parent.getDirectoryHandle(folderName,{create:true});
 for(const result of s.results){
  const parts=(result.path||result.name).split("/").filter(Boolean);
  let dir=root;
  for(const part of parts.slice(0,-1))dir=await dir.getDirectoryHandle(part,{create:true});
  const handle=await dir.getFileHandle(parts[parts.length-1],{create:true});
  const writable=await handle.createWritable();await writable.write(result.blob);await writable.close();
 }
}
$("download").onclick=async()=>{
 if(!s.results.length)return;
 const b=$("download");b.disabled=true;b.textContent="جاري حفظ المجلد...";
 try{
  if(window.bulkLogoDesktop?.saveFolder){
   const folderInput=prompt("اكتب اسم المجلد اللي هتتحفظ جواه الصور:","Bulk-Logo-Studio-Images");
   if(folderInput===null)return;
   const folderName=cleanFolderName(folderInput),files=[];
   for(const r of s.results)files.push({path:r.path||r.name,data:new Uint8Array(await r.blob.arrayBuffer())});
   const result=await window.bulkLogoDesktop.saveFolder(folderName,files);
   if(result?.canceled){status("تم إلغاء اختيار مكان الحفظ.");return}
   status("تم حفظ "+result.savedCount+" صورة داخل المجلد: "+folderName);
  }else if(typeof window.showDirectoryPicker==="function"){
   const parent=await window.showDirectoryPicker({id:"bulk-logo-studio-output",mode:"readwrite"});
   const folderInput=prompt("اكتب اسم المجلد اللي هتتحفظ جواه الصور:","Bulk-Logo-Studio-Images");
   if(folderInput===null)return;
   const folderName=cleanFolderName(folderInput);
   await saveResultsToBrowserFolder(parent,folderName);
   status("تم حفظ "+s.results.length+" صورة داخل المجلد: "+folderName);
  }else{
   const folderInput=prompt("اكتب اسمًا للمجموعة (سيتم تنزيل الصور منفصلة لأن المتصفح لا يدعم إنشاء مجلد):","Bulk-Logo-Studio-Images");
   if(folderInput===null)return;
   status("المتصفح لا يدعم الحفظ داخل مجلد مباشرة. هننزّل الصور كملفات منفصلة؛ استخدم Chrome أو Edge على الكمبيوتر لحفظها داخل مجلد واحد.");
   for(const r of s.results){const a=document.createElement("a");a.href=r.url;a.download=r.path||r.name;document.body.append(a);a.click();a.remove();await new Promise(resolve=>setTimeout(resolve,120))}
  }
 }catch(err){if(err?.name==="AbortError")status("تم إلغاء اختيار مجلد الحفظ.");else{console.error(err);status("تعذر حفظ المجلد: "+err.message)}}
 finally{b.disabled=!s.results.length;b.textContent="↓　تنزيل الصور داخل مجلد"}
};
window.addEventListener("resize",draw);
sync();syncAdvanced();summary();render();setupAndroidUpdates();
})();