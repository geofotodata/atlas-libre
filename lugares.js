/* Buscador local y consultas moderadas al geocodificador Photon. */
'use strict';
const places=[
  ['Santiago','Región Metropolitana',-33.4372,-70.6506,3,'santiago de chile'],
  ['Valparaíso','Región de Valparaíso',-33.042,-71.626,4],
  ['San José de Maipo','Región Metropolitana',-33.6411,-70.3517,3.5,'cajon del maipo'],
  ['Lebu','Región del Biobío',-37.6083,-73.6496,3],
  ['Providencia','Santiago',-33.4288,-70.6125,3],
  ['Concepción','Región del Biobío',-36.827,-73.0498,4],
  ['Lastarria','Santiago',-33.4387,-70.6408,1.2,'barrio lastarria'],
  ['Bellavista','Santiago',-33.431,-70.636,1.7,'barrio bellavista'],
  ['Plaza de Armas','Santiago',-33.4372,-70.6506,.85,'plaza de armas de santiago'],
  ['Ñuñoa','Santiago',-33.4549,-70.5979,3.5],
  ['Las Condes','Santiago',-33.411,-70.574,5],
  ['Lo Barnechea','Región Metropolitana',-33.359,-70.516,5],
  ['Pirque','Región Metropolitana',-33.6353,-70.5724,5],
  ['Isla de Maipo','Región Metropolitana',-33.753,-70.901,5],
  ['El Morado','Cajón del Maipo',-33.79,-70.07,12,'monumento natural el morado'],
  ['Embalse El Yeso','San José de Maipo',-33.675,-70.077,8],
  ['Viña del Mar','Región de Valparaíso',-33.0245,-71.5518,5],
  ['La Serena','Región de Coquimbo',-29.902,-71.252,5],
  ['Valdivia','Región de Los Ríos',-39.815,-73.245,5],
  ['Puerto Varas','Región de Los Lagos',-41.318,-72.984,4],
  ['Punta Arenas','Región de Magallanes',-53.163,-70.907,5],
  ['Temuco','Región de La Araucanía',-38.739,-72.59,5],
  ['Antofagasta','Región de Antofagasta',-23.646,-70.398,6],
  ['Puerto Montt','Región de Los Lagos',-41.47,-72.94,6],
  ['Arica','Región de Arica y Parinacota',-18.48,-70.313,5],
  ['Iquique','Región de Tarapacá',-20.214,-70.152,5],
  ['Copiapó','Región de Atacama',-27.366,-70.332,5],
  ['Rancagua','Región de O’Higgins',-34.17,-70.74,5],
  ['Talca','Región del Maule',-35.427,-71.666,5],
  ['Chillán','Región de Ñuble',-36.606,-72.103,5],
  ['Coyhaique','Región de Aysén',-45.572,-72.068,5]
].map(([title,region,lat,lon,span,alias=''])=>({title,subtitle:region+' · Chile',lat,lon,span,alias}));
const searchBox=$('query'),suggestions=$('suggestions'),menu=$('menu'),searchCache=new Map();
let results=[],selection=-1,searchTimer,ongoing,searchID=0,lastRequest=0;
function normalize(v){return v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\d]+/gu,' ').trim()}
function byPoint(lat,lon){
  return {lat,lon,span:1.2,title:'Mi lugar',subtitle:coord(lon,lat)};
}
function parsePoint(value){
  const m=value.trim().match(/^([+-]?\d+(?:\.\d+)?)\s*°?\s*([NS])?(?:\s*[,;]\s*|\s+)([+-]?\d+(?:\.\d+)?)\s*°?\s*([EOW])?$/i);
  if(!m)return null;
  const lat=m[2]?Math.abs(+m[1])*(/s/i.test(m[2])?-1:1):+m[1],lon=m[4]?Math.abs(+m[3])*(/w|o/i.test(m[4])?-1:1):+m[3];
  if(Math.abs(lat)>85||Math.abs(lon)>180)return false;
  return byPoint(lat,lon);
}
function localMatches(val){
  const term=normalize(val);
  if(!term)return places.slice(0,4);
  return places.filter(p=>normalize(p.title+' '+p.subtitle+' '+p.alias).includes(term)||normalize(p.title+' Chile')===term)
    .sort((a,b)=>Number(normalize(b.title).startsWith(term))-Number(normalize(a.title).startsWith(term))).slice(0,5);
}
function hideMenu(){
  searchID++;clearTimeout(searchTimer);ongoing?.abort();selection=-1;
  menu.hidden=true;searchBox.setAttribute('aria-expanded','false');searchBox.removeAttribute('aria-activedescendant');
}
function choose(p){
  hideMenu();
  if(expanded){
    if(imported){tell('Abre un mapa en línea para buscar otra dirección.');return}
    moveTo(p.lon,p.lat);state.marker=[p.lon,p.lat];state.span=Math.min(state.span,Math.max(.4,p.span));
    state.index=state.count-1;searchBox.value=p.title;pin(false);schedule(0,true);
  }else{
    selectPlace(p);goTo(1);
  }
}
function list(items,info=''){
  results=items;selection=-1;
  suggestions.replaceChildren();
  items.forEach((item,i)=>{
    const b=document.createElement('button');b.type='button';b.setAttribute('role','option');b.setAttribute('aria-selected','false');b.id='result'+i;
    b.innerHTML=ESC(item.title)+'<small>'+ESC(item.subtitle)+'</small>';
    b.onclick=()=>choose(item);suggestions.append(b);
  });
  $('feedback').textContent=info;
  menu.hidden=false;searchBox.setAttribute('aria-expanded','true');searchBox.removeAttribute('aria-activedescendant');
}
function photonResult(f){
  const [lon,lat]=f.geometry.coordinates,p=f.properties;
  if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lat)>85||Math.abs(lon)>180)return null;
  const title=(p.housenumber?[p.street||p.name,p.housenumber].filter(Boolean).join(' '):p.name||p.street||p.city||p.country||'').slice(0,54);
  if(!title)return null;
  const subtitle=[...new Set([p.district,p.city,p.state,p.country])].filter(x=>x&&x!==title).join(' · ').slice(0,76)||coord(lon,lat);
  const span=({country:500,state:70,county:28,city:4,district:2.6,locality:2.5,street:1.4,house:.65})[p.type]||1.7;
  return {lat,lon,title,subtitle,span};
}
async function remote(term,signal){
  const key=normalize(term);
  if(searchCache.has(key))return searchCache.get(key);
  lastRequest=Date.now();
  const arr=await request('https://photon.komoot.io/api/?q='+encodeURIComponent(term)+'&limit=7',signal,7500);
  const values=JSON.parse(utf.decode(arr)).features.map(photonResult).filter(Boolean);
  if(searchCache.size>=60)searchCache.delete(searchCache.keys().next().value);
  searchCache.set(key,values);return values;
}
function search(submit=false){
  const q=searchBox.value.trim();hideMenu();
  if(!q){list(places.slice(0,4));return}
  const coords=parsePoint(q);
  if(coords===false){list([],'Usa latitud entre −85 y 85 y longitud entre −180 y 180.');return}
  if(coords){if(submit)choose(coords);else list([coords]);return}
  const local=localMatches(q),id=searchID;
  if(submit&&local.length&&[local[0].title,local[0].alias].map(normalize).includes(normalize(q))){choose(local[0]);return}
  if(q.length<3){list(local,local.length?'':'Escribe tres letras para buscar en el mundo.');return}
  list(local,'Buscando más lugares…');
  searchTimer=setTimeout(async()=>{
    ongoing=new AbortController();
    try{
      const found=await remote(q,ongoing.signal);
      if(id!==searchID)return;
      const items=[...local];
      for(let p of found)if(!items.some(v=>normalize(v.title)===normalize(p.title)&&Math.hypot(v.lon-p.lon,v.lat-p.lat)<.08))items.push(p);
      if(submit&&items.length===1)choose(items[0]);
      else list(items,items.length?'':'No encontré ese lugar. Agrega la comuna o prueba con las coordenadas.');
    }catch{
      if(id===searchID)list(local,'La búsqueda mundial no respondió. Puedes usar una sugerencia local o escribir latitud, longitud.');
    }
  },Math.max(submit?0:510,900-(Date.now()-lastRequest)));
}
searchBox.oninput=()=>search();
searchBox.onfocus=()=>{if(!searchBox.value)search()};
searchBox.onkeydown=e=>{
  if(e.key==='Escape'&&!menu.hidden){hideMenu();e.preventDefault();e.stopPropagation();return}
  if(!['ArrowDown','ArrowUp'].includes(e.key)||!results.length||menu.hidden)return;
  e.preventDefault();selection=selection<0?(e.key==='ArrowDown'?0:results.length-1):(selection+(e.key==='ArrowDown'?1:-1)+results.length)%results.length;
  [...suggestions.children].forEach((b,i)=>b.setAttribute('aria-selected',String(i===selection)));
  const el=suggestions.children[selection];el.scrollIntoView({block:'nearest'});searchBox.setAttribute('aria-activedescendant',el.id);
};
$('searchForm').onsubmit=e=>{
  e.preventDefault();
  if(!menu.hidden&&selection>=0)choose(results[selection]);
  else if(!menu.hidden&&results.length&&$('feedback').textContent!=='Buscando más lugares…')choose(results[0]);
  else search(true);
};
document.addEventListener('pointerdown',e=>{if(!$('finder').contains(e.target))hideMenu()});
$('finder').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('finder').contains(e.relatedTarget))hideMenu()});
$('coordinates').onsubmit=e=>{e.preventDefault();choose(byPoint(Number($('lat').value),Number($('lon').value)))};
$('locate').onclick=()=>{
  if(!navigator.geolocation){report('El navegador no ofrece ubicación. Escribe un lugar o sus coordenadas.');return}
  report('Esperando tu ubicación…');
  const version=revision;
  navigator.geolocation.getCurrentPosition(({coords})=>{
    if(version!==revision)return;
    const p=byPoint(coords.latitude,coords.longitude);
    if(Math.abs(p.lat)>85){report('El punto está fuera de la zona representable.');return}
    p.title='Mi ubicación';choose(p);
  },()=>{if(version===revision)report('No se pudo conocer tu ubicación. Puedes usar la búsqueda o escribir las coordenadas.')},{timeout:12000,maximumAge:30000});
};
for(const p of places.slice(0,6)){
  const btn=document.createElement('button');btn.dataset.name=p.title;
  setPressed(btn,p.title===state.title);btn.innerHTML='<span>'+ESC(p.title)+'</span><small>'+ESC(p.subtitle.split(' · ')[0])+'</small>';
  btn.onclick=()=>choose(p);$('picks').append(btn);
}
