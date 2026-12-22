/* Salidas de Atlas Libre. El recorte cambia la ventana de la página,
   nunca el centro, ni el zoom, ni la posición de los textos. */
'use strict';
let exporting=false,requestedDPI=300,pdfLibraries;
function setupOutput(){
  for(const id of ['face','labelFace','outFace']){
    if(id==='labelFace')$(id).add(new Option('Igual a la cartela','same'));
    for(const [key,font] of Object.entries(fontSet)){
      const opt=new Option(font.name,key);opt.style.fontFamily='"'+font.name+'",serif';$(id).add(opt);
    }
    $(id).onchange=()=>{
      state[id==='outFace'?'face':id]=$(id).value;syncStyles();paint();
      if($('export').open)updatePreview();
    };
  }
  function setCut(n){
    state.cut=n;if(n===1)state.basis='final';
    syncStyles();showDimensions();if($('export').open)updatePreview();
  }
  for(const btn of $('pieces').children)btn.onclick=()=>setCut(+btn.dataset.cut);
  $('cut').onchange=()=>setCut(+$('cut').value);
  $('basis').onchange=()=>{state.basis=$('basis').value;showDimensions();updatePreview(false)};
  $('outSize').onchange=()=>{state.size=$('size').value=$('outSize').value;paint();updatePreview()};
  $('which').onchange=()=>updatePreview();
  $('format').onchange=()=>updatePreview(false);
  $('dpi').onchange=()=>{requestedDPI=+$('dpi').value;updatePreview(false)};
  $('save').onclick=()=>exportMap($('format').value);
  $('saveGeo').onclick=()=>exportMap('geojson');
  $('printNow').onclick=()=>exportMap('print');
  $('close').onclick=()=>$('export').close();
  $('export').addEventListener('cancel',e=>{if(exporting)e.preventDefault()});
  $('export').addEventListener('close',()=>{$('mini').replaceChildren()});
  window.addEventListener('afterprint',()=>{$('print').replaceChildren()});
}
function openExport(){
  if(!ready||busy||exporting)return;
  syncStyles();$('whichRow').hidden=state.count===1;
  $('which').value=state.count>1?'all':'one';
  $('which').options[0].textContent='Solo la vista activa · '+seriesName();
  $('which').options[1].textContent='Las '+state.count+' láminas';
  updatePreview();$('export').showModal();
}
function selectedIndices(){
  return $('which').value==='all'?plates.map((_,i)=>i):[state.index];
}
const pixels=(mm,dpi)=>Math.round(mm*dpi/25.4);
function updatePreview(redraw=true){
  const p=plan(state),list=selectedIndices(),n=list.length*p.pages.length;
  const kind=$('format').value,raster=kind==='png'||kind==='jpg';
  $('basisRow').hidden=p.n===1;$('dpiRow').hidden=!raster;
  $('exportMsg').textContent='';
  if(redraw){
    $('mini').style.setProperty('--ratio',p.w/p.h);
    $('mini').style.setProperty('--pages',list.length);
    const cuts=p.n===1?'':p.pages.map(({col,row,index})=>'<span class="mini-no" aria-hidden="true" style="left:'+(25+col*50)+'%;top:'+(25+row*50)+'%">'+(index+1)+'</span>').join('');
    $('mini').innerHTML=list.map(i=>'<div class="mini-page '+(p.n===2?'quartered':'')+'">'+svgPlate(plates[i],active(i),'mini'+i)+cuts+'</div>').join('');
  }
  $('summary').textContent=state.title+' · '+(state.orientation==='landscape'?'Horizontal':'Vertical');
  $('cutHelp').textContent=p.n===2?'Arma la fila superior con 1 y 2, y la inferior con 3 y 4. Imprime al 100 % y sin márgenes. Las guías solo se ven aquí.':'La vista previa muestra el mapa completo, con la tipografía elegida.';
  let desc='Mapa completo de '+dims(p.w,p.h)+'.';
  if(p.n===2){
    const iso=Object.entries({...paperSeries,A5:[148,210],A6:[105,148]}).find(([,a])=>a[0]===Math.min(p.pw,p.ph)&&a[1]===Math.max(p.pw,p.ph));
    desc+=' Cuatro hojas '+(iso?iso[0]+' ':'')+'de '+dims(p.pw,p.ph)+'.';
  }
  if(raster){
    // Evitar lienzos que desborden la memoria de teléfonos y tabletas.
    const maxArea=matchMedia('(pointer: coarse)').matches?15900000:50000000;
    let choices=[];
    for(const o of $('dpi').options){
      const d=+o.value,w=pixels(p.pw,d),h=pixels(p.ph,d);
      o.disabled=w*h>maxArea||Math.max(w,h)>16384;
      o.textContent=d+' ppp · '+w+' × '+h+' px';
      if(!o.disabled)choices.push(d);
    }
    const dpi=Math.max(choices[0],...choices.filter(d=>d<=requestedDPI));
    $('dpi').value=String(dpi);
    desc+=' '+pixels(p.pw,dpi)+' × '+pixels(p.ph,dpi)+' px por hoja.';
    if(dpi<requestedDPI)desc+=' Se ajustó la resolución por el tamaño de la imagen. El PDF mantiene los vectores.';
  }
  const pack=n>1&&kind!=='pdf';
  if(kind==='pdf')desc+=' PDF de '+n+(n===1?' página.':' páginas.');
  if(pack)desc+=' ZIP con '+n+' archivos '+kind.toUpperCase()+'.';
  $('dimensions').textContent=desc;
  $('save').textContent='Descargar '+(pack?'ZIP · ':'')+kind.toUpperCase();
}
// Ventana en coordenadas SVG de un cuadrante. Orientación y escala se heredan.
function partSVG(svg,s,page,id){
  const g=geometry(s),p=plan(s),w=g.w/p.n,h=Number(F(g.h))/p.n;
  let out=svg.replace(/width="[^"]+mm" height="[^"]+mm" viewBox="[^"]+"/,
    'width="'+p.pw+'mm" height="'+p.ph+'mm" viewBox="'+[page.col*w,page.row*h,w,h].join(' ')+'" preserveAspectRatio="none"');
  if(id)out=out.replaceAll('id="source_', 'id="'+id+'_').replaceAll('url(#source_', 'url(#'+id+'_');
  return out;
}
function loadLibrary(src){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src=src;
    script.onload=resolve;
    script.onerror=()=>{script.remove();reject(Error('No se pudo cargar el conversor de PDF. Prueba Imprimir.'))};
    document.head.append(script);
  });
}
async function setupPDF(fonts,p){
  if(!pdfLibraries)pdfLibraries=(async()=>{
    if(!window.jspdf)await loadLibrary('./jspdf.umd.min.js');
    if(!window.svg2pdf)await loadLibrary('./svg2pdf.umd.min.js');
  })().catch(e=>{pdfLibraries=null;throw e});
  await pdfLibraries;
  const doc=new window.jspdf.jsPDF({orientation:p.pw>p.ph?'landscape':'portrait',unit:'pt',format:[p.pw*72/25.4,p.ph*72/25.4],compress:true,putOnlyUsedFonts:true,floatPrecision:6});
  doc.setProperties({title:state.title||'Atlas Libre',creator:'Atlas Libre'});
  for(const f of fonts){
    doc.addFileToVFS(f.file,f.base64);doc.addFont(f.file,f.name,f.style);
    await document.fonts.load(f.style+' 16px "'+f.name+'"');
  }
  return doc;
}
async function pdfPage(doc,markup,pageNum){
  const root=new DOMParser().parseFromString(markup,'image/svg+xml').documentElement;
  if(root.localName!=='svg')throw Error('No se pudo leer el dibujo vectorial.');
  if(pageNum>1)doc.addPage();
  // Los degradados translúcidos de papel se imprimen con el color base.
  for(const rect of root.querySelectorAll('rect[fill^="url("]'))rect.remove();
  // svg2pdf pinta el trazo sobre la letra. Dibuja el halo detrás para
  // que los nombres de los lugares y la N de la brújula sigan legibles.
  for(const label of root.querySelectorAll('[paint-order="stroke"]')){
    label.before(label.cloneNode(true));
    label.setAttribute('stroke','none');
  }
  const width=doc.internal.pageSize.getWidth(),height=doc.internal.pageSize.getHeight();
  root.setAttribute('width',width);root.setAttribute('height',height);
  await doc.svg(root,{x:0,y:0,width,height,loadExternalStyleSheets:false});
}
async function imagePage(svg,p,dpi,kind){
  if(!Number.isFinite(dpi)||dpi<=0)throw Error('Elige una resolución válida.');
  const cn=document.createElement('canvas');
  cn.width=pixels(p.pw,dpi);cn.height=pixels(p.ph,dpi);
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
  try{
    const img=new Image();img.src=url;await img.decode();
    const ctx=cn.getContext('2d',{alpha:false});
    if(!ctx)throw Error('No hay memoria para esta resolución. Reduce los ppp o elige PDF.');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,cn.width,cn.height);
    ctx.drawImage(img,0,0,cn.width,cn.height);
    const mime=kind==='jpg'?'image/jpeg':'image/png';
    const blob=await new Promise(r=>cn.toBlob(r,mime,.975));
    if(!blob||blob.type!==mime)throw Error('No se pudo codificar la imagen. Reduce los ppp o prueba el PDF.');
    return withDPI(new Uint8Array(await blob.arrayBuffer()),kind,dpi);
  }finally{cn.width=0;cn.height=0;URL.revokeObjectURL(url)}
}
const crcTable=Uint32Array.from({length:256},(_,c)=>{
  for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;
  return c>>>0;
});
function crc32(data){
  let c=0xffffffff;
  for(let i=0;i<data.length;i++)c=crcTable[(c^data[i])&255]^(c>>>8);
  return (c^0xffffffff)>>>0;
}
function withDPI(b,kind,dpi){
  // El navegador suele codificar 96 ppp incluso en un lienzo de impresión.
  const view=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if(kind==='jpg'){
    if(view.getUint16(2)===0xffe0&&view.getUint32(6)===0x4a464946){
      b[13]=1;view.setUint16(14,dpi);view.setUint16(16,dpi);
      return new Blob([b],{type:'image/jpeg'});
    }
    const jfif=new Uint8Array([255,224,0,16,74,70,73,70,0,1,1,1,dpi>>8,dpi&255,dpi>>8,dpi&255,0,0]);
    return new Blob([b.subarray(0,2),jfif,b.subarray(2)],{type:'image/jpeg'});
  }
  let chunk=new Uint8Array(21),out=new DataView(chunk.buffer);
  out.setUint32(0,9);out.setUint32(4,0x70485973);
  out.setUint32(8,Math.round(dpi/.0254));out.setUint32(12,Math.round(dpi/.0254));
  chunk[16]=1;out.setUint32(17,crc32(chunk.subarray(4,17)));
  const pieces=[b.subarray(0,33),chunk];
  for(let at=33;at<b.length;){
    const end=at+view.getUint32(at)+12;
    if(view.getUint32(at+4)!==0x70485973)pieces.push(b.subarray(at,end));
    at=end;
  }
  return new Blob(pieces,{type:'image/png'});
}
// ZIP sin recompresión de imágenes. Una descarga evita los bloqueos de archivos múltiples.
async function zipFiles(files){
  const chunks=[],table=[];
  let at=0,bytes=0;
  const date=new Date(),time=date.getHours()*2048+date.getMinutes()*32+(date.getSeconds()>>1),day=(date.getFullYear()-1980)*512+(date.getMonth()+1)*32+date.getDate();
  for(const {name,blob} of files){
    const file=new TextEncoder().encode(name),crc=crc32(new Uint8Array(await blob.arrayBuffer()));
    const local=new Uint8Array(30),l=new DataView(local.buffer);
    l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);
    l.setUint16(10,time,true);l.setUint16(12,day,true);l.setUint32(14,crc,true);
    l.setUint32(18,blob.size,true);l.setUint32(22,blob.size,true);l.setUint16(26,file.length,true);
    const dir=new Uint8Array(46),d=new DataView(dir.buffer);
    d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);dir.set(local.subarray(4),6);d.setUint32(42,at,true);
    chunks.push(local,file,blob);table.push(dir,file);bytes+=dir.length+file.length;
    at+=local.length+file.length+blob.size;
  }
  const tail=new Uint8Array(22),v=new DataView(tail.buffer);
  v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);
  v.setUint32(12,bytes,true);v.setUint32(16,at,true);
  return new Blob([...chunks,...table,tail],{type:'application/zip'});
}

async function exportMap(kind){
  if(!ready||exporting)return;
  exporting=true;
  const controls=[...$('export').querySelectorAll('select,button')];
  const list=selectedIndices(),p=plan(state),num=list.length*p.pages.length;
  const name=filename('tmp').replace(/(?:-\d+)?\.tmp$/,m=>state.count>1?(''):m.slice(0,-4))+'-'+state.size+(p.n===2?'-2x2':'');
  const status=t=>{$('exportMsg').textContent=t};
  try{
    controls.forEach(b=>b.disabled=true);
    status('Preparando los datos…');
    if(kind==='geojson'){
      const plate=plates[state.index];
      download(new Blob([JSON.stringify({type:'FeatureCollection',attribution:plate.source,features:geoJSON(plate)})],{type:'application/geo+json'}),filename('geojson'));
      status('Se guardó la cartografía de la vista activa. Puede incluir elementos fuera del marco.');return;
    }
    const fonts=kind==='print'?[]:await fontFiles(state);
    const doc=kind==='pdf'?await setupPDF(fonts,p):null;
    const style=doc||kind==='print'?'':embeddedFonts(fonts);
    const files=[],prints=[];
    let seq=0;
    const order=['superior-izquierda','superior-derecha','inferior-izquierda','inferior-derecha'];
    for(const index of list){
      const s=active(index);
      const base=svgPlate(plates[index],s,'source_',style);
      for(const page of p.pages){
        seq++;
        status('Preparando hoja '+seq+' de '+num+'…');
        await new Promise(r=>setTimeout(r,20));
        let markup=partSVG(base,s,page,'al'+seq);
        if(doc){await pdfPage(doc,markup,seq);continue}
        if(kind==='print'){prints.push(markup);continue}
        const blob=kind==='svg'?new Blob([markup],{type:'image/svg+xml;charset=utf-8'}):await imagePage(markup,p,+$('dpi').value,kind);
        const suffix=(state.count>1?'-lamina-'+(index+1):'')+(p.n===2?'-'+(page.index+1)+'-'+order[page.index]:'');
        files.push({blob,name:name+suffix+'.'+kind});
      }
    }
    if(doc){
      download(doc.output('blob'),name+(list.length>1?'-serie':state.count>1?'-lamina-'+(list[0]+1):'')+'.pdf');
    }else if(prints.length){
      $('printStyle').textContent='@page{size:'+p.pw+'mm '+p.ph+'mm;margin:0}';
      $('print').innerHTML=prints.join('');
      await document.fonts.ready;$('export').close();window.print();
    }else if(files.length===1)download(files[0].blob,files[0].name);
    else{status('Reuniendo las hojas en un ZIP…');download(await zipFiles(files),name+'-'+kind+'.zip')}
    status('Archivo preparado. '+num+(num===1?' hoja.':' hojas.'));
  }catch(e){
    status('No se pudo exportar. '+(e.message||'Prueba otra resolución.')+(kind==='pdf'?' También puedes usar Imprimir y elegir Guardar como PDF.':''));
  }finally{
    controls.forEach(b=>b.disabled=false);exporting=false;
  }
}
