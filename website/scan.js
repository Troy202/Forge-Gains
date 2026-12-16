// Barcodes: read them with the camera, a photo or by typing, then look the product up in Open Food Facts.
(()=>{
const OFF='https://world.openfoodfacts.org';
let stream=null,stop=null;
const say=t=>{$('scanmsg').textContent=t};
const loadZxing=()=>window.ZXing?Promise.resolve():new Promise((ok,no)=>{const s=el('script',{src:'zxing.min.js'});s.onload=ok;s.onerror=()=>{s.remove();no(new Error('zxing'))};document.head.append(s)});
const FORMATS=['ean_13','ean_8','upc_a','upc_e'];
async function native(){try{if(!('BarcodeDetector'in window))return null;const have=await BarcodeDetector.getSupportedFormats(),formats=FORMATS.filter(f=>have.includes(f));return formats.length?new BarcodeDetector({formats}):null}catch{return null}}
function close(){stop?.();stop=null;stream?.getTracks().forEach(t=>t.stop());stream=null;$('camera').hidden=true;$('video').srcObject=null}

async function camera(){
 close();
 if(!navigator.mediaDevices?.getUserMedia){say('This browser will not open the camera here. Take a photo of the barcode or type the number instead.');return}
 say('Starting the camera.');
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false})}
 catch{say('The camera is blocked or missing. Take a photo of the barcode or type the number instead.');return}
 const video=$('video');video.srcObject=stream;$('camera').hidden=false;
 try{await video.play()}catch{}
 say('Hold the barcode flat, inside the frame.');
 const found=code=>{close();lookup(code)};
 const detector=await native();
 if(detector){let live=true;stop=()=>{live=false};
  const look=async()=>{if(!live)return;try{const[hit]=await detector.detect(video);if(hit&&live){found(hit.rawValue);return}}catch{}setTimeout(look,200)};look();return}
 try{await loadZxing()}catch{close();say('The barcode reader did not load. Type the number instead.');return}
 if(!stream)return;
 const reader=new ZXing.BrowserMultiFormatReader();stop=()=>reader.reset();
 reader.decodeFromStream(stream,video,result=>{if(result&&stream)found(result.getText())}).catch(()=>{close();say('The camera could not be read. Type the number instead.')})}

async function photo(file){
 if(!file)return;close();say('Reading the photo.');
 const url=URL.createObjectURL(file),img=new Image();
 try{img.src=url;await img.decode();
  const detector=await native();let code=detector?(await detector.detect(img))[0]?.rawValue:null;
  if(!code){await loadZxing();code=(await new ZXing.BrowserMultiFormatReader().decodeFromImageElement(img)).getText()}
  lookup(code)}
 catch{say('No barcode found in that photo. Try a closer, sharper one, or type the number.')}
 finally{URL.revokeObjectURL(url)}}

/* Open Food Facts gives grams per 100 g or 100 ml; convert to the units used on this page. */
const FIELDS={p:['proteins',1],c:['carbohydrates',1],f:['fat',1],sugar:['sugars',1],fiber:['fiber',1],sat:['saturated-fat',1],na:['sodium',1e3],caf:['caffeine',1e3],
 va:['vitamin-a',1e6],vc:['vitamin-c',1e3],vd:['vitamin-d',1e6],ve:['vitamin-e',1e3],vk:['vitamin-k',1e6],b6:['vitamin-b6',1e3],b12:['vitamin-b12',1e6],fol:['vitamin-b9',1e6],ca:['calcium',1e3],fe:['iron',1e3],mg:['magnesium',1e3],k:['potassium',1e3],zn:['zinc',1e3]};
function toFood(code,product){const n=product?.nutriments||{},per={};
 const value=(key,scale)=>{const v=Number(n[key+'_100g']);return n[key+'_100g']!==''&&n[key+'_100g']!=null&&Number.isFinite(v)&&v>=0?v*scale:null};
 const kcal=value('energy-kcal',1)??(value('energy',1)!=null?value('energy',1)/4.184:null);if(kcal!=null&&kcal<=900)per.kcal=kcal;
 for(const[k,[key,scale]]of Object.entries(FIELDS)){const v=value(key,scale);if(v!=null&&(scale!==1||v<=100))per[k]=v}
 const brand=String(product?.brands||'').split(',')[0].trim(),title=String(product?.product_name||'').trim()||'Product '+code;
 const name=(brand&&!title.toLowerCase().includes(brand.toLowerCase())?`${brand} ${title}`:title).slice(0,90);
 const serving=Number(product?.serving_quantity),portions=[];
 if(serving>0&&serving<=2000)portions.push([`1 serving${product.serving_size?', '+String(product.serving_size).slice(0,30):''}`,serving]);
 portions.push(['100 g',100]);
 return{name,portions,per,src:'barcode',code}}

async function lookup(raw){
 const code=String(raw).replace(/\D/g,'');
 if(code.length<8||code.length>14){say('A product barcode has 8 to 14 digits.');return}
 const known=myFoods().find(f=>f.code===code);
 if(known){log(known);return}
 say(`Looking up ${code}.`);
 let data;
 try{const r=await fetch(`${OFF}/api/v2/product/${code}.json?fields=product_name,brands,serving_size,serving_quantity,nutriments`,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
  if(r.status===404)data={status:0};else if(!r.ok)throw 0;else data=await r.json()}
 catch{say("Couldn't reach the product database from here. Check your connection, or add the food yourself below.");return}
 if(!data?.status||!data.product){say(`${code} isn't in the product database. Add it yourself from its label below.`);$('own').elements.n.focus();return}
 const food=toFood(code,data.product);
 if(food.per.kcal==null){say(`Found ${food.name}, but it has no nutrition listed. Add the numbers from its label below.`);$('own').elements.n.value=food.name.slice(0,60);return}
 remember(food);vocab=null;log(food)}
/* A scan goes straight into today's list as one serving; the amount can be changed. */
function log(food){const[label,grams]=food.portions[0],entry=addFood(food,grams,label==='100 g'?label:`1 × ${label}`,mealNow());
 say('');$('scanned').replaceChildren(el('h3',{},food.name),el('p',{},`Logged ${label==='100 g'?'100 g':'one serving'}. ${facts(entry.t,hidden()?['caf']:KEYS)}.`),
  el('p',{class:'src'},'From Open Food Facts, which anyone can edit. Check it against the label.'),
  el('div',{class:'row'},el('button',{type:'button',class:'mini',onclick:()=>{remove(entry);choose(food);$('scanned').replaceChildren()}},'Change the amount'),
   el('button',{type:'button',class:'mini',onclick:()=>{remove(entry);$('scanned').replaceChildren();note('Removed.')}},'Undo')))}
function remove(entry){today_.items=today_.items.filter(x=>x!==entry);saveDay();renderDay()}

window.initScan=()=>{
 $('scanbtn').onclick=camera;$('camclose').onclick=()=>{close();say('')};
 $('photo').onchange=()=>{photo($('photo').files[0]);$('photo').value=''};
 $('codeform').onsubmit=ev=>{ev.preventDefault();lookup($('code').value)};
 addEventListener('pagehide',close);document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream){close();say('')}})};
window.Barcode={lookup,toFood};
})();
