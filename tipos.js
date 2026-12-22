/* Fuentes abiertas servidas desde GitHub Pages. Solo se incorporan las elegidas. */
'use strict';
const paperSeries={A0:[841,1189],A1:[594,841],A2:[420,594],A3:[297,420],A4:[210,297]};
const fontSet={
  fell:{name:'IM Fell English',regular:'IMFeENrm28P.ttf',italic:'IMFeENit28P.ttf',small:'IMFeENsc28P.ttf'},
  crimson:{name:'Crimson Text',regular:'CrimsonText-Regular.ttf',italic:'CrimsonText-Italic.ttf'},
  spectral:{name:'Spectral',regular:'Spectral-Regular.ttf',italic:'Spectral-Italic.ttf'},
  alegreya:{name:'Alegreya Sans',regular:'AlegreyaSans-Regular.ttf',italic:'AlegreyaSans-Italic.ttf'},
  lato:{name:'Lato',regular:'Lato-Regular.ttf',italic:'Lato-Italic.ttf'}
};
const headingFont=face=>fontSet[face].name+(fontSet[face].small?' SC':'');
const mapFace=s=>s.labelFace==='same'?s.face:s.labelFace;
const storedFonts=new Map();
async function fontFiles(s){
  const files=[];
  for(const id of new Set([s.face,mapFace(s)])){
    const f=fontSet[id];
    files.push([f.name,'normal',f.regular],[f.name,'italic',f.italic]);
    if(f.small)files.push([headingFont(id),'normal',f.small]);
  }
  return Promise.all(files.map(async([name,style,file])=>{
    if(!storedFonts.has(file)){
      const res=await fetch('./'+file);
      if(!res.ok)throw Error('No se pudo incorporar '+name+'. Reintenta la descarga.');
      const bytes=new Uint8Array(await res.arrayBuffer());
      if(bytes[0]!==0||bytes[1]!==1)throw Error('No se recibió la fuente '+name+'.');
      let str='';for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
      storedFonts.set(file,btoa(str));
    }
    return {name,style,file,base64:storedFonts.get(file)};
  }));
}
function embeddedFonts(files){
  return '<style>'+files.map(f=>'@font-face{font-family:"'+f.name+'";font-style:'+f.style+';src:url(data:font/ttf;base64,'+f.base64+') format("truetype")}').join('')+'</style>';
}
function syncStyles(){
  for(let id of ['outFace','face'])$(id).value=state.face;
  $('labelFace').value=state.labelFace;$('outSize').value=state.size;
  $('cut').value=state.cut;$('basis').value=state.basis;
  for(let btn of $('pieces').children)setPressed(btn,+btn.dataset.cut===state.cut);
}
function showDimensions(){
  const p=plan(state);
  $('fontSample').textContent=state.title||'Atlas Libre';
  $('fontSample').style.fontFamily='"'+headingFont(state.face)+'",serif';
  $('labelSample').style.fontFamily='"'+fontSet[mapFace(state)].name+'",serif';
  $('paper').classList.toggle('quartered',state.cut===2);
  $('sizeHelp').textContent=(state.cut===2?'4 hojas de '+dims(p.pw,p.ph)+' · ':'')+'Mapa armado de '+dims(p.w,p.h)+'.';
}
function plan(s){
  const {mmW,mmH}=geometry(s),n=s.cut;
  const scale=s.basis==='sheet'?n:1,w=mmW*scale,h=mmH*scale;
  const pages=Array.from({length:n*n},(_,k)=>({col:k%n,row:Math.floor(k/n),index:k}));
  return {w,h,pw:w/n,ph:h/n,n,pages};
}
const dims=(x,y)=>number(x)+' × '+number(y)+' mm';

