/* Atlas Libre · lectura MVT 2, teselas XYZ y coordenadas de trabajo.
   El espacio de dibujo es Mercator normalizado. GeoJSON permanece en WGS84. */
'use strict';
const pi=Math.PI, rad=pi/180, earth=40075.016686;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const wrap=x=>((x%1)+1)%1;
const world=([lon,lat])=>[(lon+180)/360,(1-Math.asinh(Math.tan(clamp(lat,-85,85)*rad))/pi)/2];
const geo=([x,y])=>[wrap(x)*360-180,Math.atan(Math.sinh((1-2*y)*pi))/rad];
const kmWorld=lat=>earth*Math.cos(lat*rad);
function lens(s,g){
  const [cx,cy]=world([s.lon,s.lat]), k=g.mw*kmWorld(s.lat)/s.span;
  const a=s.angle*rad,c=Math.cos(a),d=Math.sin(a),mx=g.x+g.mw/2,my=g.y+g.mh/2;
  const point=([x,y])=>{const dx=(x-cx-Math.round(x-cx))*k,dy=(y-cy)*k;
    return [mx+c*dx-d*dy,my+d*dx+c*dy]};
  const offset=([x,y])=>[(c*x+d*y)/k,(c*y-d*x)/k];
  const back=([x,y])=>{const [dx,dy]=offset([x-mx,y-my]);return [cx+dx,cy+dy]};
  const w=(Math.abs(c)*g.mw+Math.abs(d)*g.mh)/k,h=(Math.abs(c)*g.mh+Math.abs(d)*g.mw)/k;
  return {point,back,offset,cx,cy,k,box:[cx-w/2,cy-h/2,cx+w/2,cy+h/2]};
}
// Cada bloque de longitud variable se lee sobre la vista original.
const utf=new TextDecoder();
class Reader {
  constructor(buf){this.b=buf;this.i=0}
  varint(){
    let v=0,j=1;
    for(let n=0;n<10 && this.i<this.b.length;n++){
      let b=this.b[this.i++]; v+=(b&127)*j;if(b<128)return v;j*=128;
    }
    throw Error('Entero inválido en la tesela');
  }
  get more(){return this.i<this.b.length}
  fields(fun){
    while(this.more){
      const tag=this.varint(),field=tag>>3,wire=tag&7;
      if(wire===0){fun(field,this.varint(),wire);continue}
      let size=wire===2?this.varint():wire===1?8:wire===5?4:-1;
      if(size<0||this.i+size>this.b.length)throw Error('Tesela incompleta');
      let b=this.b.subarray(this.i,this.i+size);this.i+=size;fun(field,b,wire);
    }
  }
  signed(){const n=this.varint();return (n>>>1)^-(n&1)}
}
function mvtValue(buf){
  let out;
  new Reader(buf).fields((f,v)=>{
    if(f===1)out=utf.decode(v);
    else if(f===2||f===3){let view=new DataView(v.buffer,v.byteOffset,v.byteLength);out=f===2?view.getFloat32(0,true):view.getFloat64(0,true)}
    else if(f===6)out=(v>>>1)^-(v&1);
    else if(f===7)out=!!v;
    else out=v;
  });return out;
}
function mvtGeometry(buf,type,x,y,n,extent){
  let r=new Reader(buf),i=0,j=0,out=[],line;
  while(r.more){
    const cmd=r.varint(),id=cmd&7,count=cmd>>>3;
    if(!count||count>buf.length)throw Error('Geometría inválida');
    if(id===7){if(line?.length)line.push(line[0]);continue}
    if(id!==1&&id!==2)throw Error('Comando MVT desconocido');
    for(let p=0;p<count;p++){
      i+=r.signed();j+=r.signed();
      if(id===1){line=[];out.push(line)}
      if(!line)throw Error('Falta inicio de línea');
      line.push([(x+i/extent)/n,(y+j/extent)/n]);
    }
  }
  return out.filter(a=>a.length>=type);
}
const mapLayers=new Set(['water','waterway','water_name','building','transportation','transportation_name','place','landcover','landuse','park','mountain_peak','boundary']);
function classify(layer,p,type){
  const c=p.class;
  switch(layer){
    case 'transportation_name': return p.name?'streetName':null;
    case 'transportation':
      if(['rail','transit'].includes(c))return 'rail';
      if(['motorway','trunk','primary','secondary'].includes(c))return 'artery';
      if(['minor','tertiary','residential','unclassified','living_street','raceway','busway'].includes(c))return 'street';
      if(['path','track','service','footway','steps','pedestrian','cycleway'].includes(c))return 'path';
      return null;
    case 'water':return 'water';
    case 'waterway':return c==='river'?'river':'stream';
    case 'water_name':return 'waterName';
    case 'building':return 'building';
    case 'park':return 'green';
    case 'landcover':return ['wood','forest','grass','grassland','wetland','farmland','scrub','meadow','heath','orchard'].includes(c)?'green':c==='sand'?'sand':null;
    case 'landuse':return ['park','grass','garden','forest','cemetery','recreation_ground','village_green','meadow','golf_course'].includes(c)?'green':c==='residential'?'town':null;
    case 'boundary':return p.admin_level<=6?'boundary':null;
    case 'mountain_peak':return 'peak';
    case 'place':return p.name?'place':null;
  }
}
function decodeTile(data,tile,accept=mapLayers){
  const {x,y,z}=tile,n=2**z,items=[];
  new Reader(data).fields((f,layerData)=>{
    if(f!==3)return;
    let layer,extent=4096,features=[],keys=[],values=[];
    new Reader(layerData).fields((id,b)=>{
      if(id===1)layer=utf.decode(b);
      else if(id===2)features.push(b);
      else if(id===3)keys.push(utf.decode(b));
      else if(id===4)values.push(b);
      else if(id===5)extent=b;
    });
    if(!accept.has(layer)||!extent)return;
    const decoded=new Map();
    for(let buf of features){
      let props=Object.create(null),type,geom;
      new Reader(buf).fields((field,b)=>{
        if(field===2){
          let r=new Reader(b);while(r.more){
            const name=keys[r.varint()],idx=r.varint();
            if(!['name','name:es','name_es','class','subclass','rank','brunnel','admin_level','ele','ref'].includes(name))continue;
            if(!decoded.has(idx))decoded.set(idx,mvtValue(values[idx]));
            props[name]=decoded.get(idx);
          }
        }else if(field===3)type=b;else if(field===4)geom=b;
      });
      if(!geom||!type)continue;
      props.name=props['name:es']||props.name_es||props.name;
      const kind=classify(layer,props,type);
      if(!kind)continue;
      const lines=mvtGeometry(geom,type,x,y,n,extent);
      if(lines.length)items.push({kind,type,lines,p:props});
    }
  });
  return {...tile,items};
}
function tilesFor(box,z){
  const n=2**z,out=[];
  const x0=Math.floor(box[0]*n),x1=Math.floor(box[2]*n),y0=Math.max(0,Math.floor(box[1]*n)),y1=Math.min(n-1,Math.floor(box[3]*n));
  for(let i=x0;i<=x1;i++)for(let y=y0;y<=y1;y++){
    const x=(i+n)%n;out.push({z,x,y,key:z+'/'+x+'/'+y});
  }
  return out.sort((a,b)=>Math.hypot(a.x-(x0+x1)/2,a.y-(y0+y1)/2)-Math.hypot(b.x-(x0+x1)/2,b.y-(y0+y1)/2));
}
async function request(url,signal,ms=13000){
  let ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),ms);
  const stop=()=>ctrl.abort();
  if(signal?.aborted)stop();
  signal?.addEventListener('abort',stop,{once:true});
  try{
    let r=await fetch(url,{signal:ctrl.signal,credentials:'omit'});
    if(!r.ok)throw Error('Servicio cartográfico · '+r.status);
    return await r.arrayBuffer();
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
}
let tileSource=null;
async function getSource(){
  if(!tileSource)tileSource=request('https://tiles.openfreemap.org/planet',null,9000).then(data=>{
    const url=JSON.parse(utf.decode(data)).tiles?.[0];
    if(!url?.startsWith('https://tiles.openfreemap.org/')||!url.includes('{z}'))throw Error('Origen de datos no reconocido');
    return url;
  }).catch(e=>{tileSource=null;throw e});
  return tileSource;
}
const mapCache=new Map(),demCache=new Map();
async function cached(cache,t,build,limit){
  if(cache.has(t.key)){let v=cache.get(t.key);cache.delete(t.key);cache.set(t.key,v);return v}
  const v=await build(t);
  if(cache.size>=limit)cache.delete(cache.keys().next().value);
  cache.set(t.key,v);return v;
}
async function mapTile(t,signal,source){
  return cached(mapCache,t,async()=>{
    const url=source.replace('{z}',t.z).replace('{x}',t.x).replace('{y}',t.y);
    let bytes=new Uint8Array(await request(url,signal));
    if(bytes[0]===31&&bytes[1]===139){
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      bytes=new Uint8Array(await new Response(stream).arrayBuffer());
    }
    return decodeTile(bytes,t);
  },36);
}
async function groupLoad(tasks,fn,signal,parallel=4){
  const out=new Array(tasks.length);let index=0;
  async function next(){while(index<tasks.length&&!signal.aborted){const i=index++;out[i]=await fn(tasks[i])}}
  await Promise.all(Array.from({length:Math.min(parallel,tasks.length)},next));
  signal.throwIfAborted();return out;
}
async function loadMap(s,g,signal){
  const view=lens(s,g);
  const z=clamp(Math.floor(Math.log2(kmWorld(s.lat)*2.45/s.span)),1,14);
  const source=await getSource();
  let jobs=tilesFor(view.box,z);
  return groupLoad(jobs,t=>mapTile(t,signal,source),signal);
}

// Datos de altura Mapzen Terrarium. Un dato ausente nunca se sustituye por cero.
async function terrainTile(t,signal){
  return cached(demCache,t,async()=>{
    const bytes=await request('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+t.key+'.png',signal,11500);
    const img=await createImageBitmap(new Blob([bytes],{type:'image/png'}),{colorSpaceConversion:'none'});
    const cn=document.createElement('canvas');cn.width=256;cn.height=256;
    const ctx=cn.getContext('2d');ctx.drawImage(img,0,0);img.close();
    const rgb=ctx.getImageData(0,0,256,256).data,alt=new Float32Array(65536);
    for(let i=0;i<alt.length;i++)alt[i]=rgb[i*4]*256+rgb[i*4+1]+rgb[i*4+2]/256-32768;
    return alt;
  },18);
}
async function heightField(s,g,signal){
  const v=lens(s,g),z=clamp(Math.floor(Math.log2(kmWorld(s.lat)*1.05/s.span)),1,13);
  const n=2**z,extra=2/(256*n),b=v.box;
  const todo=tilesFor([b[0]-extra,b[1]-extra,b[2]+extra,b[3]+extra],z);
  const tiles=await groupLoad(todo,t=>terrainTile(t,signal),signal,3);
  const grid=new Map(todo.map((t,i)=>[t.y*n+t.x,tiles[i]]));
  function raw(x,y){
    const tile=grid.get(Math.floor(y/256)*n+(Math.floor(x/256)+n)%n);
    return tile?.[(y&255)*256+(x&255)]??NaN;
  }
  function sample(p){
    let x=p[0]*n*256-.5,y=p[1]*n*256-.5,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
    return (raw(i,j)*(1-a)+raw(i+1,j)*a)*(1-b)+(raw(i,j+1)*(1-a)+raw(i+1,j+1)*a)*b;
  }
  let w=clamp(Math.ceil(s.span/kmWorld(s.lat)*n*256),55,185),h=Math.round(w*g.mh/g.mw),rows=[];
  for(let j=0;j<=h;j++){
    let row=[];
    for(let i=0;i<=w;i++)row.push(sample(v.back([g.x+g.mw*i/w,g.y+g.mh*j/h])));
    rows.push(row);
  }
  return {w,h,rows};
}
function topoLines(field,g,theme){
  if(!field)return {drawing:'',interval:null};
  const {w,h,rows}=field,flat=rows.flat().filter(Number.isFinite);
  if(!flat.length)return {drawing:'',interval:null};
  const min=Math.max(0,Math.min(...flat)),max=Math.max(...flat),target=Math.max(10,(max-min)/24);
  const base=10**Math.floor(Math.log10(target));
  const step=[1,2,2.5,5,10].map(k=>base*k).find(k=>k>=target);
  let thin='',major='',hatch='',colors=['#a5b781','#b7c08c','#d3c899','#dbb386','#c88c5e','#a77558','#9b725d'],bands=colors.map(()=>'');
  const dx=g.mw/w,dy=g.mh/h;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=[rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]];
    const low=Math.min(...a),high=Math.max(...a);
    if(!Number.isFinite(low+high)||high<=0)continue;
    const x=g.x+i*dx,y=g.y+j*dy,xx=[x,x+dx,x+dx,x],yy=[y,y,y+dy,y+dy],avg=a.reduce((ac,v)=>ac+v,0)/4;
    if(theme==='atlas'&&avg>0){
      // Triángulos recortados a intervalos hipsométricos constantes por lámina.
      const band=Math.max(step,Math.ceil((max-min)/7/step)*step);
      const floor=Math.floor(min/step)*step;
      let from=clamp(Math.floor((low-floor)/band),0,6),to=clamp(Math.floor((high-floor)/band),0,6);
      for(let idx=from;idx<=to;idx++){
        let ring=xx.map((v,m)=>[v,yy[m],a[m]]);
        for(const side of [0,1]){
          if((side===0&&idx===0)||(side===1&&idx===6))continue;
          const threshold=floor+(idx+side)*band,left=ring;ring=[];
          for(let k=0;k<left.length;k++){
            let p=left[k],q=left[(k+1)%left.length];
            const keep=r=>side?r[2]<threshold:r[2]>=threshold;
            if(keep(p))ring.push(p);
            if(keep(p)!==keep(q)){
              const t=(threshold-p[2])/(q[2]-p[2]);
              ring.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),threshold]);
            }
          }
        }
        if(ring.length>2)bands[idx]+='M'+ring.map(a=>F(a[0])+','+F(a[1])).join('L')+'Z';
      }
    }
    // Intersecciones de la curva con los bordes de la celda.
    for(let v=Math.max(step,Math.ceil(low/step)*step);v<high;v+=step){
      let cuts=[];
      for(let k=0;k<4;k++){
        const l=(k+1)%4;
        if((a[k]>v)===(a[l]>v))continue;
        let t=(v-a[k])/(a[l]-a[k]);
        cuts.push([xx[k]+t*(xx[l]-xx[k]),yy[k]+t*(yy[l]-yy[k])]);
      }
      if(cuts.length===4&&((avg>v)===(a[0]>v)))cuts.unshift(cuts.pop());
      while(cuts.length>=2){
        const p=cuts.pop(),q=cuts.pop(),seg='M'+p.map(F).join(',')+'L'+q.map(F).join(',');
        if(Math.round(v/step)%5===0)major+=seg;else thin+=seg;
      }
    }
    if(theme==='topo'&&high-low>step*.14){
      let u=a[0]+a[3]-a[1]-a[2],v=a[0]+a[1]-a[2]-a[3],len=Math.hypot(u,v);
      if(len<.01)continue;
      let l=Math.min(1,len/step)*.68*Math.min(dx,dy)/len;
      hatch+='M'+F(x+dx*.5-u*l/2)+','+F(y+dy*.5-v*l/2)+'l'+F(u*l)+','+F(v*l);
    }
  }
  const paint=bands.map((d,i)=>d?'<path d="'+d+'" fill="'+colors[i]+'" stroke="'+colors[i]+'" stroke-width=".65"/>':'').join('');
  const drawing='<g opacity=".6">'+paint+'</g><g stroke="#895d38" fill="none"><path d="'+thin+'" opacity=".57" stroke-width=".65"/><path d="'+major+'" opacity=".8" stroke-width="1.1"/><path d="'+hatch+'" opacity=".62" stroke-width=".85"/></g>';
  return {drawing,interval:major||thin?step:null};
}
