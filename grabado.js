/* Composición cartográfica y exportación vectorial. */
const $=id=>document.getElementById(id);
const ESC=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));
const F=x=>Number(x).toFixed(1);
const number=(v,dec=1)=>Number(v.toFixed(dec)).toLocaleString('es-CL',{maximumFractionDigits:dec});
const distance=v=>v>=1?number(v,v<5?2:1)+' km':number(v*1000,0)+' m';
const coord=(lon,lat)=>Math.abs(lat).toFixed(4)+'° '+(lat<0?'S':'N')+'  ·  '+Math.abs(lon).toFixed(4)+'° '+(lon<0?'O':'E');
const themes={
  engrave:{name:'Plano 1890',desc:'Tinta negra y parques verdes',paper:'#fdfaf0',ink:'#28251f',brick:'#af9f87',town:'#ede5d6',water:'#a9cbd0',bank:'#486d78',park:'#bdcdac',line:'#4b483e',road:'#fffdf4',tint:'#85653c'},
  atlas:{name:'Atlas',desc:'Color según la altitud',paper:'#f5e5c5',ink:'#342b22',brick:'#b8866b',town:'#e3c4a0',water:'#9bc2ca',bank:'#496e7e',park:'#93ae78',line:'#704d38',road:'#fff2cf',tint:'#a16a38'},
  topo:{name:'Carta de relieve',desc:'Curvas y trazos en sepia',paper:'#f1dfb9',ink:'#3e3022',brick:'#be9d78',town:'#e9d2aa',water:'#abc7c3',bank:'#557878',park:'#b2b98c',line:'#765139',road:'#f9e9c9',tint:'#87522f'},
  mono:{name:'Tinta negra',desc:'Líneas y tramas sin color',paper:'#faf9f3',ink:'#191917',brick:'#a5a5a0',town:'#edede9',water:'#c9ccc9',bank:'#515554',park:'#d9dad6',line:'#31312e',road:'#fffefa',tint:'#67665e'},
  night:{name:'Nocturno',desc:'Fondo azul noche, calles en oro y agua turquesa',paper:'#0e1b2b',ink:'#ffedca',brick:'#34455a',town:'#1b2c40',water:'#23698a',bank:'#84d7e2',park:'#214743',line:'#68778a',road:'#d0a971',tint:'#b48c63',accent:'#ffac80'}
};
function geometry(s){
  const d=paperSeries[s.size],hor=s.orientation==='landscape';
  const [mmW,mmH]=hor?d.slice().reverse():d;
  const w=hor?1414:1000,h=w*mmH/mmW,x=48,y=48;
  return {mmW,mmH,w,h,x,y,mw:w-2*x,mh:h-2*y};
}
function star(x,y,r=17,pts=5){
  return Array.from({length:pts*2},(_,i)=>{
    const a=pi*i/pts,scale=r*(i%2?.407:1);
    return (i?'L':'M')+F(x+Math.sin(a)*scale)+','+F(y-Math.cos(a)*scale);
  }).join('')+'Z';
}
function compass(x,y,t,angle){
  let ticks='',rays='';
  for(let i=0;i<48;i++)ticks+='<path transform="rotate('+i*7.5+')" d="M0 -46V-'+(i%6?42:37)+'"/>';
  for(let i=0;i<8;i++){
    const l=i%2?28:52;
    rays+='<g transform="rotate('+i*45+')"><path fill="'+(i===0?(t.accent||'#9e3225'):t.ink)+'" d="M0 -'+l+'L-6 0H0Z"/><path fill="'+t.paper+'" d="M0 -'+l+'L6 0H0Z"/></g>';
  }
  return '<g transform="translate('+x+' '+y+') rotate('+angle+')" stroke="'+t.ink+'" stroke-width="1"><circle fill="'+t.paper+'" opacity=".91" r="48"/><circle fill="none" r="46"/>'+ticks+'<circle fill="none" r="38"/>'+rays+'<circle fill="'+t.paper+'" r="5"/><text stroke="'+t.paper+'" stroke-width="3" paint-order="stroke" y="-55" font-size="21">N</text></g>';
}
function frame(g,t,s){
  const {x,y,mw,mh,w,h}=g;
  const rect=(p,sw)=>'<rect x="'+p+'" y="'+p+'" width="'+(w-p*2)+'" height="'+F(h-p*2)+'" stroke-width="'+sw+'"/>';
  let bands='',corners='';
  for(let [len,u,v,a] of [[mw,x,y],[mw,x,y+mh],[mh,x,y,90],[mh,x+mw,y,90]]){
    const num=Math.round(len/70)*2,dx=len/num;
    bands+='<g transform="translate('+u+' '+v+') rotate('+(a||0)+')">';
    for(let i=0;i<num;i++){
      bands+='<path stroke-width=".9" d="M'+F(i*dx)+' -4v8"/>';
      if(i%2===0)bands+='<path stroke-width="5.5" d="M'+F(i*dx)+' 0h'+F(dx)+'"/>';
    }
    bands+='</g>';
  }
  for(let a of [0,1,2,3]){
    const u=a===1||a===2?w-26:26,v=a>=2?h-26:26;
    corners+='<g transform="translate('+u+' '+v+') rotate('+a*90+')"><circle r="8" fill="'+t.paper+'"/><path d="'+star(0,0,10,8)+'" fill="'+t.ink+'"/><path d="M12 -4H70L82 0 70 4H16M-4 12V70L0 82 4 70V16M7 7L17 17"/></g>';
  }
  return '<g stroke="'+t.ink+'" fill="none">'+(s.frame==='double'?rect(19,1)+rect(23,2.5)+rect(30,.8)+rect(38,1.1)+rect(44,.8)+bands+rect(52,1.3)+corners:s.frame==='simple'?rect(43,1.5)+rect(48,1):'')+'</g>';
}
const titleIdea='Atlas Libre';
const mapTitle=s=>s.title.trim()||(s.heading??titleIdea).trim()||'Mapa sin título';
const cleanTitle=value=>value.trim().toLocaleLowerCase('es').replace(/\s+/g,' ');
function upperLine(s){
  const upper=(s.heading??titleIdea).trim();
  const same=cleanTitle(upper)===cleanTitle(s.title);
  const series=s.count>1?'Lámina '+['I','II','III'][s.index]+' de '+['','I','II','III'][s.count]:'';
  return [same?'':upper,series].filter(Boolean).join(' · ');
}
// Una sola posición para el dibujo, la vista ampliada y el área táctil.
function cartoucheBox(g){
  return {x:g.x+239,y:g.y+g.mh-232,halfWidth:216,height:210};
}
function titleHit(g,point,scale){
  const box=cartoucheBox(g);
  const [x,y]=[point[0]-box.x,point[1]-box.y];
  if(Math.abs(x)>box.halfWidth||Math.abs(y-54)>Math.max(52,21/scale))return null;
  return y<45?'heading':'title';
}
function cartouche(s,g,t){
  const box=cartoucheBox(g);
  let scale='',target=s.span*300/g.mw,base=10**Math.floor(Math.log10(target)),d=[5,2,1].map(v=>v*base).find(v=>v<=target),len=d*g.mw/s.span;
  if(s.scale){
    for(let i=0;i<4;i++)scale+='<rect x="'+F(-len/2+len*i/4)+'" y="158" width="'+F(len/4)+'" height="6" stroke="'+t.ink+'" fill="'+(i%2?(t.accent?t.paper:t.road):t.ink)+'"/>';
    scale+='<text x="'+F(-len/2)+'" y="182" font-size="15">0</text><text x="'+F(len/2)+'" y="182" font-size="15">'+distance(d)+'</text>';
  }
  const caption=s.title.trim(),cap=upperLine(s);
  const family=headingFont(s.face);
  const font=(str,max,width=380,spacing=0)=>{
    const n=Math.max(1,Array.from(str).length);
    const available=width-spacing*n;
    let units=n*.665;
    if(typeof document!=='undefined'&&document.createElement){
      const context=cartouche.context??=document.createElement('canvas').getContext('2d');
      if(context){
        context.font='100px "'+family+'", Georgia, serif';
        units=Math.max(units,context.measureText(str).width/100);
      }
    }
    return Math.min(max,available/units);
  };
  const txt=(str,v,max,attrs='',width=380,spacing=0)=>'<text y="'+v+'" font-size="'+F(font(str,max,width,spacing))+'" '+attrs+'>'+ESC(str)+'</text>';
  const point=s.marker||[s.lon,s.lat];
  let note=s.note.trim();
  const short=cap.length<=13;
  const spacing=short?1.6:.6;
  const decor=cap&&short?'M-153 29H-106M106 29H153':'';
  return '<g class="cartouche" transform="translate('+box.x+' '+F(box.y)+')"><rect x="-216" y="0" width="432" height="210" fill="'+t.paper+'" stroke="'+t.ink+'" stroke-width="2"/><rect x="-210" y="6" width="420" height="198" fill="none" stroke="'+t.ink+'"/><path d="'+decor+'M-176 98H-10L0 94L10 98H176" fill="none" stroke="'+t.ink+'"/>'+
  (cap?txt(cap,34,18,'font-family="'+family+',Georgia,serif" letter-spacing="'+spacing+'" fill="'+(s.theme==='mono'?t.ink:(t.accent||'#943d2c'))+'"',short?196:370,spacing):'')+
  (caption?txt(caption,cap?80:66,43,'font-family="'+family+',Georgia,serif"'):'')+txt(s.subtitle,121,21,'font-style="italic"')+
  (s.coords?txt(coord(...point),145,16,'letter-spacing="1.1"'):'')+scale+
  (note?txt(note,197,14,'font-style="italic"'):'')+'</g>';
}
function pathsAndNames(plate,s,g,t,id){
  const v=lens(s,g),defs=[],paths=[],candidates=[];
  const addPath=(e,p)=>{if(!p)return;return '<path d="'+p+'" '+e+'/>'};
  for(const [i,tile] of plate.tiles.entries()){
    let cut='';
    if(tile.key){
      const n=2**tile.z,tl=v.point([tile.x/n,tile.y/n]);
      // Recorte al borde de cada tesela. Se elimina el solapamiento de los márgenes MVT.
      defs.push('<clipPath id="'+id+'c'+i+'"><rect transform="translate('+tl.join(' ')+') rotate('+s.angle+')" x="-.28" y="-.28" width="'+(v.k/n+.56)+'" height="'+(v.k/n+.56)+'"/></clipPath>');
      cut=' clip-path="url(#'+id+'c'+i+')"';
    }
    const pathsByKind=Object.create(null);
    for(const {kind,p,type,lines} of tile.items){
      const textOnly=['streetName','place','peak','waterName'].includes(kind);
      if(textOnly&&(!s.labels||!p.name))continue;
      if(!s.roads&&['street','artery','path','rail','streetName'].includes(kind)||!s.water&&['water','river','stream','waterName'].includes(kind)||!s.parks&&kind==='green'||!s.buildings&&kind==='building'||!s.contours&&kind==='contour')continue;
      if(kind==='building'&&s.span>7)continue;
      if(kind==='path'&&s.span>32)continue;
      let data='';
      for(const line of lines){
        if(!line.length)continue;
        let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
        const pts=line.map(q=>{let pt=v.point(q);minX=Math.min(minX,pt[0]);maxX=Math.max(maxX,pt[0]);minY=Math.min(minY,pt[1]);maxY=Math.max(maxY,pt[1]);return pt});
        if(maxX<g.x-3||minX>g.x+g.mw+3||maxY<g.y-3||minY>g.y+g.mh+3)continue;
        if(textOnly){
          let a=pts[0],b=pts.at(-1),l=Math.hypot(b[0]-a[0],b[1]-a[1]),angle=0;
          let name=p.name;
          if(type===2){
            name=String(name).replace(/^Avenida /,'Av. ').replace(/^Calle /,'');
            if(l<name.length*6.5||l<52)continue;
            angle=Math.atan2(b[1]-a[1],b[0]-a[0])/rad;
            if(Math.abs(angle)>90)angle+=angle>0?-180:180;
            const mid=pts[Math.floor(pts.length/2)];
            if(Math.abs((b[0]-a[0])*(mid[1]-a[1])-(b[1]-a[1])*(mid[0]-a[0]))/l>14)continue;
          }
          candidates.push({kind,name,angle,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,priority:kind==='place'?4000-(+p.rank||20)*20:kind==='waterName'?2450:kind==='peak'?1800:Math.min(l,900)+(['primary','secondary','trunk'].includes(p.class)?500:0),major:['city','town','village'].includes(p.class)});
        }else{
          if(type===3&&Math.max(maxX-minX,maxY-minY)<.55)continue;
          data+='M'+pts.map(p=>p.map(F).join(',')).join('L')+(type===3?'Z':'');
        }
      }
      if(data)(pathsByKind[kind]??=[]).push(data);
    }
    let d='',k=s.weight*clamp(1.4/Math.sqrt(s.span/3),.75,3.7);
    function draw(kind,attrs){
      if(pathsByKind[kind])d+=addPath(attrs,pathsByKind[kind].join(''));
    }
    const stroke=(c,w,extra='')=>'fill="none" stroke="'+c+'" stroke-width="'+w+'" '+extra;
    const fill=(c,extra='')=>'fill="'+c+'" '+extra;
    draw('town',fill(t.town,'opacity=".47"'));
    draw('sand',fill(t.town));
    draw('green',fill(t.park,'stroke="'+t.line+'" stroke-width=".5" opacity=".85"'));
    draw('green',fill('url(#'+id+'trees)'));
    draw('contour',stroke(t.tint,.83*s.weight));
    draw('building',fill(t.brick,'stroke="'+t.line+'" stroke-width=".52" fill-rule="evenodd" opacity=".84"'));
    draw('water',fill(t.water,'fill-rule="evenodd" stroke="'+t.bank+'" stroke-width="1.45"'));
    draw('water',fill('url(#'+id+'waves)','fill-rule="evenodd"'));
    draw('stream',stroke(t.bank,1.3*k));draw('river',stroke(t.bank,3.1*k));draw('river',stroke(t.water,2.1*k));
    draw('boundary',stroke(t.tint,1.45,'stroke-dasharray="7 3 1 3"'));
    draw('path',stroke(t.line,.81*k,'stroke-dasharray="2.4 1.5" opacity=".85"'));
    draw('street',stroke(t.line,2.7*k));draw('artery',stroke(t.ink,4.6*k));
    draw('street',stroke(t.road,1.64*k));draw('artery',stroke(t.road,3.26*k));
    draw('artery',stroke(t.tint,.43*k,'opacity=".55"'));
    draw('rail',stroke(t.ink,1.6*k));draw('rail',stroke(t.road,.85*k,'stroke-dasharray="5 4"'));
    paths.push('<g'+cut+'>'+d+'</g>');
  }
  const labels=[],taken=[[g.x+231,g.y+g.mh-126,228,124],[g.x+g.mw-83,g.y+91,71,79]],seen=new Set();
  if(s.marker)taken.push([...v.point(world(s.marker)),20,22]);
  for(let {name,x,y,angle,kind,major} of candidates.sort((a,b)=>b.priority-a.priority)){
    if(seen.has(name))continue;
    const sz=kind==='place'?(major?29:21):kind==='streetName'?14:17;
    const w=name.length*.48*sz/2,h=.55*sz,cs=Math.abs(Math.cos(angle*rad)),sn=Math.abs(Math.sin(angle*rad)),u=w*cs+h*sn+7,b=w*sn+h*cs+6;
    if(x-u<g.x||x+u>g.x+g.mw||y-b<g.y||y+b>g.y+g.mh||taken.some(([a,c,d,e])=>Math.abs(x-a)<d+u&&Math.abs(y-c)<e+b))continue;
    seen.add(name);taken.push([x,y,u,b]);
    labels.push('<text transform="translate('+F(x)+' '+F(y)+') rotate('+F(angle)+')" y="'+F(sz*.3)+'" font-size="'+sz+'" '+(kind==='waterName'?'fill="'+t.bank+'" font-style="italic"':kind==='place'?'font-family="'+headingFont(mapFace(s))+',Georgia,serif"':'')+'>'+ESC(kind==='peak'?'▲ '+name:name)+'</text>');
    if(labels.length>=90)break;
  }
  return {defs:defs.join(''),paths:paths.join(''),labels:labels.join('')};
}

function svgPlate(plate,s,id='art',fonts=''){
  const g=geometry(s),t=themes[s.theme],{w,h,x,y,mw,mh,mmW,mmH}=g;
  const view=lens(s,g);
  const cacheKey=[s.face,s.labelFace,s.size,s.theme,s.angle,s.span,s.lon,s.lat,s.orientation,s.weight,s.roads,s.water,s.buildings,s.parks,s.contours,s.labels,id].join('/');
  if(plate.key!==cacheKey){
    plate.drawing=pathsAndNames(plate,s,g,t,id);
    plate.key=cacheKey;
  }
  if(plate.dem&&plate.demKey!==s.theme+s.size){
    plate.elevation=topoLines(plate.dem,g,s.theme);plate.demKey=s.theme+s.size;
  }
  let {defs,paths,labels}=plate.drawing;
  let starMark='',grid='',detail='';
  const red=s.theme==='mono'?t.ink:(t.accent||'#ad3123');
  if(s.marker){
    const pt=view.point(world(s.marker));
    starMark='<path stroke="'+t.paper+'" stroke-width="3.5" fill="'+red+'" d="'+star(...pt,21)+'"/>';
  }
  if(s.grid)for(let i=1;i<6;i++)grid+='<path d="M'+F(x+i*mw/6)+' '+F(y)+'v'+F(mh)+'M'+F(x)+' '+F(y+i*mh/6)+'h'+F(mw)+'"/>';
  if(s.detail&&s.index<s.count-1)detail='<rect x="'+F(x+mw*.4)+'" y="'+F(y+mh*.4)+'" width="'+F(mw/5)+'" height="'+F(mh/5)+'" stroke="'+red+'" stroke-width="2" fill="none"/>';
  const interval=plate.elevation?.interval;
  const desc=plate.source+(interval&&s.contours?' · Curvas cada '+number(interval)+' m':'');
  const patina=s.theme==='night'?'':'<rect width="'+w+'" height="'+h+'" fill="url(#'+id+'paper)"/>';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+mmW+'mm" height="'+mmH+'mm" viewBox="0 0 '+w+' '+F(h)+'" role="img" aria-label="'+ESC(mapTitle(s))+'" font-family="'+fontSet[s.face].name+',Georgia,serif" text-anchor="middle" fill="'+t.ink+'">'+
    '<title>'+ESC(mapTitle(s))+'</title><desc>'+ESC(desc)+'</desc><defs>'+fonts+defs+
    '<clipPath id="'+id+'box"><rect x="'+x+'" y="'+y+'" width="'+mw+'" height="'+mh+'"/></clipPath>'+
    '<pattern id="'+id+'trees" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M1 4q2 -5 4 0M7 10q2 -5 4 0" fill="none" stroke="'+t.ink+'" stroke-width=".9" opacity=".47"/></pattern>'+
    '<pattern id="'+id+'waves" width="9" height="6" patternUnits="userSpaceOnUse"><path d="M0 2H9" stroke="'+t.bank+'" stroke-width=".7" opacity=".48"/></pattern>'+
    '<linearGradient id="'+id+'paper" x2="1" y2=".1"><stop stop-color="'+t.tint+'" stop-opacity=".08"/><stop offset=".57" stop-color="#ffffff" stop-opacity=".11"/><stop offset="1" stop-color="'+t.tint+'" stop-opacity=".08"/></linearGradient></defs>'+
    '<rect width="'+w+'" height="'+h+'" fill="'+t.paper+'"/>'+patina+
    '<g clip-path="url(#'+id+'box)"><g id="'+id+'map" stroke-linejoin="round" stroke-linecap="round">'+
    (plate.dem&&s.contours&&['atlas','topo'].includes(s.theme)?plate.elevation.drawing:'')+paths+
    '<g stroke="'+t.paper+'" font-family="'+fontSet[mapFace(s)].name+',Georgia,serif" stroke-width="3.4" paint-order="stroke">'+labels+'</g>'+starMark+'</g>'+
    '<g fill="none" stroke="'+t.ink+'" stroke-dasharray="4 5" stroke-width=".9" opacity=".34">'+grid+'</g>'+detail+'</g>'+
    frame(g,t,s)+(s.north?compass(w-131,141,t,s.angle):'')+cartouche(s,g,t)+
    '<text x="'+F(w/2)+'" y="'+F(h-6)+'" font-size="'+F(Math.min(13,(w-120)/(.56*Math.max(desc.length,1))))+'">'+ESC(desc)+'</text></svg>';
}
