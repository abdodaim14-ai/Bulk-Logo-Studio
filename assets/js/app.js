(()=>{
"use strict";
const $=id=>document.getElementById(id);
const s={images:[],logo:null,logoURL:null,index:0,results:[],drag:false,offset:{x:0,y:0},v:{size:22,opacity:85,rotation:0,margin:3,x:97,y:97}};
const canvas=$("preview"),ctx=canvas.getContext("2d");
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
   const logo=await load(s.logoURL),w=canvas.width*s.v.size/100,h=w*logo.naturalHeight/logo.naturalWidth;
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
 load(src).then(()=>{
  if(s.logoURL)URL.revokeObjectURL(s.logoURL);
  s.logo=file;s.logoURL=src;summary();draw();status("تمت إضافة الشعار: "+file.name);
 }).catch(err=>{URL.revokeObjectURL(src);console.error(err);status("المتصفح مش قادر يقرأ الشعار. حوّله إلى PNG أو JPG أو WEBP وجرب تاني.")});
}
$("images").addEventListener("change",e=>{add(e.target.files);e.target.value=""});
$("folder").addEventListener("change",e=>{add(e.target.files);e.target.value=""});
$("logo").addEventListener("change",e=>{setLogo(e.target.files&&e.target.files[0]);e.target.value=""});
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
 const im=await load(item.url),logo=await load(s.logoURL),c=document.createElement("canvas");
 c.width=im.naturalWidth;c.height=im.naturalHeight;
 const g=c.getContext("2d"),w=c.width*s.v.size/100,h=w*logo.naturalHeight/logo.naturalWidth;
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
sync();summary();render();
})();