'use strict';
const layerNames={roads:'Calles',buildings:'Edificios',water:'Agua',parks:'Vegetación',contours:'Relieve y curvas',labels:'Nombres'};
const design={coords:'Coordenadas',scale:'Escala gráfica',north:'Norte',grid:'Retícula'};
const composition={heading:titleIdea,face:'fell',labelFace:'same',cut:1,basis:'final',theme:'engrave',orientation:'portrait',size:'A3',frame:'double',weight:1,coords:true,scale:true,north:true,grid:true,detail:true,note:'',count:1,index:0};
const state={...composition,angle:0,marker:null,lat:-33.4372,lon:-70.6506,span:3,title:'Santiago',subtitle:'Región Metropolitana · Chile',roads:true,water:true,parks:true,buildings:true,contours:true,labels:true};
let origin={...state},step=0,pinMode=false,plates=[],imported=null,task,delay,revision=0,busy=false,ready=false,expanded=false;
const attribution='OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors · openstreetmap.org/copyright';
const demAttribution=' · DEM Mapzen · geofotodata.github.io/atlas-libre/DATA-SOURCES.md';
const seriesName=(i=state.index)=>['Región','Ciudad','Detalle'][3-state.count+i];
const active=(i=state.index)=>({...state,index:i,span:state.span*5**(state.count-i-1)});
const setPressed=(el,yes)=>el.setAttribute('aria-pressed',String(yes));
const hasDEM=()=>!imported&&state.contours&&['topo','atlas'].includes(state.theme);
function plateFor(index){
  return {tiles:imported?[imported.tile]:[],original:imported?.features,source:imported?.source||attribution,index};
}
function tell(text){$('status').textContent=text;$('status').hidden=!text}
function warn(msg){
  $('issue').hidden=!msg;$('issue').querySelector('span').textContent=msg||'';
}
function report(text){$('locMessage').hidden=!text;$('locMessage').textContent=text}
function setExport(value){
  ready=value;$('downloads').disabled=!value;
  $('next').disabled=step===3&&!value;
}
function refreshText(){
  const a=active();
  $('caption').textContent=mapTitle(state);
  $('editTitle').setAttribute('aria-label','Editar título del mapa, '+mapTitle(state));
  $('breadth').textContent=distance(a.span)+' de ancho';
  $('spanText').textContent=distance(a.span);$('angleText').textContent=state.angle===0?'Norte arriba':state.angle+'°';
  $('span').value=Math.round(1000*Math.log(state.span/.08)/Math.log(maxSpan()/.08));
  $('angle').value=state.angle;
  $('weightText').textContent=number(state.weight)+'×';$('weight').value=state.weight;
  $('lat').value=state.lat.toFixed(6);$('lon').value=state.lon.toFixed(6);
  $('remove').hidden=!state.marker;
  $('pinCoord').textContent=state.marker?coord(...state.marker):'';
  $('put').textContent=state.marker?'★ Mover estrella':'★ Poner estrella';
  $('detailRow').hidden=state.count===1;
  $('tip').textContent=pinMode?'Pulsa sobre el mapa para poner la estrella.':'Arrastra el mapa para moverlo. Usa + y − para cambiar la escala.';
  $('series').hidden=state.count===1;
  [...$('series').children].forEach((b,i)=>{b.textContent=seriesName(i)+' · '+distance(active(i).span);setPressed(b,i===state.index)});
  $('demNote').textContent=imported?'Las curvas se toman de tu archivo.':'El atlas y la carta usan alturas de Mapzen. La disponibilidad depende de la zona.';
  $('terrainCredit').textContent=plates[state.index]?.dem?' · Mapzen y colaboradores':'';
  $('credit').hidden=!!imported;
  document.querySelectorAll('[data-km]').forEach(b=>setPressed(b,Math.abs(a.span-Number(b.dataset.km))<.001));
}
function sync(){
  syncStyles();
  for(const hint of document.querySelectorAll('[data-place]')){
    hint.textContent=origin.title;hint.hidden=!origin.title||origin.title===titleIdea;
  }
  for(const k of ['title','heading','subtitle','note','size','frame'])$(k).value=state[k];
  for(const k of [...Object.keys(layerNames),...Object.keys(design),'detail'])$(k).checked=state[k];
  for(const key of ['theme','count','orientation']){
    document.querySelectorAll('[data-'+key+']').forEach(btn=>{
      setPressed(btn,btn.dataset[key]===String(state[key]));
      if(key==='count')btn.disabled=!!imported&&+btn.dataset.count>1;
    });
  }
  $('countNote').textContent=imported?'Los archivos locales se componen como una lámina.':['','Una vista del lugar que elegiste.','La ciudad y un detalle cinco veces más cerca.','Tres escalas del mismo centro. Cada lámina acerca el mapa cinco veces.'][state.count];
  $('series').replaceChildren();
  for(let i=0;i<state.count;i++){
    const btn=document.createElement('button');
    btn.onclick=()=>{state.index=i;paint()};$('series').appendChild(btn);
  }
  refreshText();
}
function paint(){
  const a=active(),g=geometry(a),el=$('paper');
  showDimensions();
  el.style.setProperty('--ratio',g.mmW/g.mmH);
  el.classList.toggle('widepaper',g.mmW>g.mmH);
  el.innerHTML=svgPlate(plates[state.index]||plateFor(state.index),a,'current');
  refreshText();
}
function schedule(ms=230,clear=false){
  revision++;const id=revision;
  clearTimeout(delay);task?.abort();warn('');setExport(false);
  busy=true;
  if(clear||imported||!plates.length)plates=Array.from({length:state.count},(_,i)=>plateFor(i));
  paint();
  if(imported){busy=false;tell('');setExport(true);return}
  tell('Dibujando '+(state.title||'el mapa')+'…');
  delay=setTimeout(()=>updateMaps(id),ms);
}
async function updateMaps(id){
  task=new AbortController();
  const {signal}=task,g=geometry(state);
  let warning='';
  const order=[state.index,...Array.from({length:state.count},(_,i)=>i).filter(i=>i!==state.index)];
  try{
    for(const index of order){
      const s=active(index);
      let plate=plateFor(index);
      const dem=hasDEM()?heightField(s,g,signal).catch(()=>null):null;
      plate.tiles=await loadMap(s,g,signal);
      if(id!==revision)return;
      plates[index]=plate;paint();
      if(dem){
        tell('Trazando el relieve…');
        plate.dem=await dem;
        if(id!==revision)return;
        if(plate.dem)plate.source+=demAttribution;else warning='No llegó el relieve. Se ve la base cartográfica sin altitudes.';
        paint();
      }
      if(index!==order.at(-1))tell('Preparando la serie…');
    }
    if(!plates[state.index].tiles.some(t=>t.items.length))warning='Esta zona tiene muy pocos datos. Prueba una vista más amplia.';
    tell('');warn(warning);setExport(true);
  }catch(e){
    if(id!==revision)return;
    task.abort();tell('');
    warn('No llegó la cartografía. Reintenta o abre la muestra en «Coordenadas e importación de datos».');
    setExport(false);
  }finally{if(id===revision)busy=false}
}
function moveTo(lon,lat){
  state.lon=((lon+540)%360)-180;state.lat=clamp(lat,-85,85);
}
function setOrigin(place){
  // Un título escrito por la persona se conserva al cambiar de lugar.
  const title=state.title===origin.title?place.title:state.title;
  origin={...place};
  Object.assign(state,place,{title,marker:null,angle:0,span:clamp(place.span,.08,maxSpan()),index:state.count-1});
}
function selectPlace(place){
  imported=null;setOrigin(place);
  $('query').value='';$('file').value='';$('importMessage').textContent='';
  $('picks').querySelectorAll('button').forEach(btn=>setPressed(btn,btn.dataset.name===place.title));
  pin(false);report('');sync();schedule(0,true);
}
function goTo(index){
  step=index;
  [...$('steps').children].forEach((b,i)=>{if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
  document.querySelectorAll('.pane').forEach((p,i)=>p.hidden=i!==index);
  $('prev').hidden=index===0;$('stepText').textContent=['I','II','III','IV'][step]+' de IV';
  $('next').textContent=['Elegir estilo →','Encuadrar →','Editar lámina →','Descargar ↓'][index];
  $('next').disabled=step===3&&!ready;
  if($('steps').getBoundingClientRect().top<0)$('steps').scrollIntoView({block:'start'});
}
function pin(on){
  pinMode=on;setPressed($('mark'),on);$('paper').classList.toggle('pinning',on);
  refreshText();
}
function expand(on,marking=false){
  expanded=on;$('desk').classList.toggle('expanded',on);
  $('expandFind').hidden=$('done').hidden=!on;
  $('full').hidden=on;
  (on?$('expandFind'):$('finderHome')).append($('finder'));
  $('menu').hidden=true;$('query').setAttribute('aria-expanded','false');
  $('query').placeholder=on?'Busca una dirección o un lugar':'Por ejemplo, San José de Maipo';
  if(!on)$('query').value='';
  pin(on&&marking);
}
function resetView(){
  moveTo(origin.lon,origin.lat);state.span=clamp(origin.span,.08,maxSpan());state.angle=0;schedule(0);
}
const maxSpan=()=>1000/5**(state.count-1);
function zoom(factor,anchor){
  const a=active(),g=geometry(a),before=lens(a,g);
  state.span=clamp(state.span*factor,.08,maxSpan());
  if(anchor){
    const prev=before.back(anchor),curr=lens(active(),g).back(anchor);
    moveTo(...geo([before.cx+prev[0]-curr[0],before.cy+prev[1]-curr[1]]));
  }
  schedule();
}
function previewTitle(){
  const s={...active(),title:$('draftTitle').value,heading:$('draftHeading').value};
  const repeated=s.heading.trim()&&cleanTitle(s.heading)===cleanTitle(s.title);
  $('headingHelp').textContent=repeated?'El texto coincide con el título y se muestra una sola vez.':'Déjalo en blanco para quitarlo.';
  const g=geometry(s),t=themes[s.theme],box=cartoucheBox(g);
  const view=[box.x-box.halfWidth-2,box.y-2,box.halfWidth*2+4,box.height+4];
  $('titleSample').innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view.join(' ')+'" text-anchor="middle" fill="'+t.ink+'" font-family="'+fontSet[s.face].name+',Georgia,serif">'+cartouche(s,g,t)+'</svg>';
}
function openTitleEditor(field='title'){
  const dialog=$('titleEditor');
  if(dialog.open||$('export').open)return;
  $('draftTitle').value=state.title;
  $('draftHeading').value=state.heading;
  previewTitle();
  dialog.showModal();
  const input=field==='heading'&&upperLine(state)?$('draftHeading'):$('draftTitle');
  input.focus();input.select();
}
function setupTitle(){
  $('editTitle').onclick=()=>openTitleEditor();
  $('draftTitle').oninput=$('draftHeading').oninput=previewTitle;
  $('cancelTitle').onclick=()=>$('titleEditor').close();
  $('editTitleForm').onsubmit=e=>{
    e.preventDefault();
    state.title=$('title').value=$('draftTitle').value.trim();
    state.heading=$('heading').value=$('draftHeading').value.trim();
    $('titleEditor').close();paint();
  };
  for(const group of document.querySelectorAll('[data-suggest-for]')){
    const target=$(group.dataset.suggestFor);
    for(const button of group.querySelectorAll('button')){
      button.onclick=()=>{
        target.value=button.textContent;
        target.dispatchEvent(new Event('input',{bubbles:true}));
      };
    }
  }
}
function setup(){
  for(const [container,items] of [['layers',layerNames],['elements',design]]){
    for(const [key,name] of Object.entries(items)){
      const label=document.createElement('label');
      label.innerHTML='<input id="'+key+'" type="checkbox" checked> '+name;$(container).append(label);
    }
  }
  for(const [k,t] of Object.entries(themes)){
    let btn=document.createElement('button');btn.dataset.theme=k;
    btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 52 59" preserveAspectRatio="xMidYMid slice"><rect width="52" height="59" fill="'+t.paper+'"/><path d="M0 0H26Q40 25 12 43L0 54Z" fill="'+t.park+'"/>'+
    (['topo','atlas'].includes(k)?Array.from({length:10},(_,i)=>'<path d="M'+(4+i*3)+' -3C'+(35+i*3)+' 20 '+(-20+i*3)+' 26 '+(6+i*3)+' 62" stroke="'+t.tint+'" fill="none" stroke-width=".75"/>').join(''):'')+
    '<path d="M-1 45Q19 15 34 22T55 7" stroke="'+t.bank+'" stroke-width="9" fill="none"/><path d="M-1 45Q19 15 34 22T55 7" stroke="'+t.water+'" stroke-width="7.5" fill="none"/><path d="M10 59L48 -4M5 0L42 63M0 55L59 24M40 18L54 48M0 17L52 59M20 62L52 10M0 11L19 0M0 49L55 18" stroke="'+(k==='night'?t.road:t.ink)+'" stroke-width=".95" fill="none"/></svg><span>'+t.name+'<small>'+t.desc+'</small></span>';
    btn.onclick=()=>{state.theme=k;sync();schedule(0)};$('themes').append(btn);
  }
  for(const btn of $('steps').children)btn.onclick=()=>goTo(+btn.dataset.step);
  $('prev').onclick=()=>goTo(step-1);$('next').onclick=()=>step===3?openExport():goTo(step+1);
  $('downloads').onclick=openExport;
  for(const k of ['count','orientation'])for(const b of $(k).children)b.onclick=()=>{
    if(k==='count'){state.count=+b.dataset.count;state.index=state.count-1;state.span=Math.min(state.span,maxSpan())}
    else state.orientation=b.dataset.orientation;
    sync();schedule(0,k==='count');
  };
  for(const btn of $('presets').children)btn.onclick=()=>zoom(+btn.dataset.km/active().span);
  for(const key of ['title','heading','subtitle','note','size','frame'])$(key).oninput=()=>{state[key]=$(key).value;paint()};
  for(const key of [...Object.keys(layerNames),...Object.keys(design),'detail'])$(key).onchange=()=>{
    state[key]=$(key).checked;
    if(key==='contours')schedule(0);else paint();
  };
  $('weight').oninput=e=>{state.weight=+e.target.value;paint()};
  $('angle').oninput=e=>{state.angle=+e.target.value;schedule()};
  $('span').oninput=e=>{state.span=.08*(maxSpan()/.08)**(+e.target.value/1000);schedule()};
  $('northUp').onclick=()=>{state.angle=0;schedule(0)};
  $('plus').onclick=()=>zoom(1/1.4);$('minus').onclick=()=>zoom(1.4);
  $('recenter').onclick=$('restore').onclick=resetView;
  $('mark').onclick=()=>pin(!pinMode);$('full').onclick=()=>expand(true,pinMode);
  $('put').onclick=()=>expand(true,true);$('done').onclick=()=>expand(false);
  $('remove').onclick=()=>{state.marker=null;pin(false);paint()};
  $('reset').onclick=()=>{Object.assign(state,composition,{title:origin.title,subtitle:origin.subtitle,angle:0,marker:null});sync();schedule(0,true)};
  $('retry').onclick=()=>schedule(0,true);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.defaultPrevented&&!$('export').open&&!$('titleEditor').open){if(expanded)expand(false);else pin(false)}
  });
  setupTitle();sync();goTo(0);
}
function gestures(){
  const el=$('paper'),touches=new Map();
  let drag;
  function point(e){
    const b=el.getBoundingClientRect(),g=geometry(state);
    return [(e.clientX-b.left)/b.width*g.w,(e.clientY-b.top)/b.height*g.h];
  }
  function focus(){
    const [a,b]=[...touches.values()];
    return b?{at:[(a[0]+b[0])/2,(a[1]+b[1])/2],len:Math.hypot(a[0]-b[0],a[1]-b[1])}:{at:a,len:0};
  }
  function begin(moved=false){
    const f=focus(),s=active(),view=lens(s,geometry(s));
    drag={...f,original:view.back(f.at),span:state.span,moved};
  }
  el.onpointerdown=e=>{
    if(e.button!==0||touches.size>=2)return;
    el.setPointerCapture(e.pointerId);touches.set(e.pointerId,point(e));begin(touches.size===2);
  };
  el.onpointermove=e=>{
    if(!touches.has(e.pointerId)||!drag)return;
    touches.set(e.pointerId,point(e));
    const {at,len}=focus(),d=drag;
    if(!d.moved&&Math.hypot(at[0]-d.at[0],at[1]-d.at[1])<7)return;
    d.moved=true;
    if(d.len&&len)state.span=clamp(d.span*d.len/len,.08,maxSpan());
    const a=active(),g=geometry(a),view=lens(a,g),off=view.offset([at[0]-g.w/2,at[1]-g.h/2]);
    moveTo(...geo([d.original[0]-off[0],d.original[1]-off[1]]));
    const k=d.span/state.span;
    $('currentmap')?.setAttribute('transform','translate('+at.join(' ')+') scale('+k+') translate('+-d.at[0]+' '+-d.at[1]+')');
    $('breadth').textContent=distance(active().span)+' de ancho';
  };
  function titleAt(p){
    const g=geometry(state);
    return titleHit(g,p,el.getBoundingClientRect().width/g.w);
  }
  function end(e){
    if(!touches.has(e.pointerId)||!drag)return;
    touches.delete(e.pointerId);
    const d=drag;drag=null;
    const field=!d.moved&&!pinMode&&e.type==='pointerup'?titleAt(d.at):null;
    if(d.moved)schedule();
    else if(field)openTitleEditor(field);
    else if(pinMode&&e.type==='pointerup'){
      const g=geometry(state),p=point(e);
      if(p[0]>=g.x&&p[0]<=g.x+g.mw&&p[1]>=g.y&&p[1]<=g.y+g.mh){
        state.marker=geo(lens(active(),g).back(p));pin(false);paint();
      }
    }
    if(touches.size)begin(true);
  }
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=end;
  el.ondblclick=e=>{if(!titleAt(point(e)))zoom(.5,point(e))};
  el.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0019,-.4,.4)),point(e))},{passive:false});
  el.onkeydown=e=>{
    let dir={ArrowUp:[0,-65],ArrowDown:[0,65],ArrowLeft:[-65,0],ArrowRight:[65,0]}[e.key];
    if(dir){
      e.preventDefault();const g=geometry(state);moveTo(...geo(lens(active(),g).back([g.w/2+dir[0],g.h/2+dir[1]])));schedule();
    }else if(['+','=','-'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?1.4:1/1.4)}
    else if(e.key==='Enter'&&pinMode){state.marker=[state.lon,state.lat];pin(false);paint()}
  };
}

function download(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function filename(ext){
  const name=(state.title||'mapa').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  return 'atlas-libre-'+(name||'mapa')+(state.count>1?'-'+(state.index+1):'')+'.'+ext;
}
async function openData(file,muestra=false){
  if(!muestra&&!file)return;
  try{
    if(file?.size>40*1024*1024)throw Error('El archivo supera el límite de 40 MB.');
    const text=muestra?await (await fetch('./demo.json')).text():await file.text();
    const raw=text.trim().startsWith('<')?null:JSON.parse(text);
    const features=raw?parseGeoJSON(raw):parseXml(text);
    const [south,west,north,east]=coordinateBounds(features);
    const lon=(west+east)/2,lat=(south+north)/2,g=geometry(state);
    const span=1.12*Math.max((east-west)*kmWorld(lat)/360,(north-south)*earth/360*g.mw/g.mh);
    const source=muestra?'© OpenStreetMap contributors · openstreetmap.org/copyright · West Oakland, archivo OSMnx':$('importSource').value.trim()||String(raw?.attribution||'Datos importados').slice(0,150);
    const tile=asTile(features);
    imported={tile,features,source};
    state.count=1;
    setOrigin({lon,lat,title:muestra?'West Oakland':file.name.replace(/\.[^.]+$/,'').slice(0,54),span:muestra?.24:clamp(span,.08,1000),subtitle:muestra?'California · Estados Unidos':'Datos importados'});
    $('importMessage').textContent=features.length+' elementos importados.';
    sync();schedule(0,true);
  }catch(e){$('importMessage').textContent='No se pudo abrir el archivo. '+e.message}
}
$('file').onchange=e=>openData(e.target.files[0]);$('demo').onclick=()=>openData(null,true);
$('importSource').oninput=e=>{if(imported){imported.source=e.target.value||'Datos importados';plates[0].source=imported.source;paint()}};
setupOutput();setup();gestures();schedule(0,true);
