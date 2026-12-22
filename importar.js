function parseGeoJSON(raw){if(raw.type==='FeatureCollection'&&Array.isArray(raw.features)){if(raw.features.length>100000)throw Error('Máximo 100.000 elementos por archivo.');return raw.features.filter(f=>f?.geometry&&['LineString','MultiLineString','Polygon','MultiPolygon','Point','MultiPoint'].includes(f.geometry.type));}if(raw.type==='Feature'&&raw.geometry)return [raw];if(Array.isArray(raw.elements))return overpassToFeatures(raw.elements);throw Error('Archivo no reconocido: usa GeoJSON o JSON de Overpass.')}
function joinRings(segs){let remaining=segs.map(a=>a.slice()),rings=[];const eq=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1];while(remaining.length){let r=remaining.shift();let found=true;while(!eq(r[0],r.at(-1))&&found){found=false;for(let i=0;i<remaining.length;i++){let s=remaining[i];if(eq(r.at(-1),s[0])){r.push(...s.slice(1));remaining.splice(i,1);found=true;break}if(eq(r.at(-1),s.at(-1))){r.push(...s.slice(0,-1).reverse());remaining.splice(i,1);found=true;break}}}if(eq(r[0],r.at(-1))&&r.length>=4)rings.push(r)}return rings}
function inside(p,r){let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){if((r[i][1]>p[1])!==(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])hit=!hit}return hit}
function overpassToFeatures(els){const out=[],skip=new Set();const geom=a=>(a||[]).filter(p=>p&&Number.isFinite(p.lon)&&Number.isFinite(p.lat)).map(p=>[p.lon,p.lat]);for(const e of els){if(e.type!=='relation'||!e.tags||e.tags.type!=='multipolygon')continue;const members=e.members||[],outer=joinRings(members.filter(m=>m.role==='outer'||m.role==='').map(m=>geom(m.geometry)).filter(a=>a.length>1)),inner=joinRings(members.filter(m=>m.role==='inner').map(m=>geom(m.geometry)).filter(a=>a.length>1));if(outer.length){const coords=outer.map(r=>[r,...inner.filter(q=>inside(q[0],r))]);out.push({type:'Feature',properties:e.tags,geometry:{type:'MultiPolygon',coordinates:coords}});members.forEach(m=>skip.add(m.ref))}}
for(const e of els){if(e.type!=='way'||!e.tags||skip.has(e.id))continue;const c=geom(e.geometry);if(c.length<2)continue;const t=e.tags,closed=c[0][0]===c.at(-1)[0]&&c[0][1]===c.at(-1)[1];const poly=closed&&c.length>=4&&t.area!=='no'&&!t.highway&&!t.waterway&&(t.building||t.natural||t.landuse||t.leisure||t.water||t.area==='yes');out.push({type:'Feature',properties:t,geometry:{type:poly?'Polygon':'LineString',coordinates:poly?[c]:c}})}return out}
function parseXml(text){const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.querySelector('parsererror'))throw Error('XML no válido.');const nodes=new Map(Array.from(doc.querySelectorAll('node')).map(x=>[x.getAttribute('id'),{lon:Number(x.getAttribute('lon')),lat:Number(x.getAttribute('lat'))}]));return overpassToFeatures(Array.from(doc.querySelectorAll('way')).map(w=>({type:'way',id:Number(w.getAttribute('id')),tags:Object.fromEntries(Array.from(w.querySelectorAll('tag')).map(t=>[t.getAttribute('k'),t.getAttribute('v')])),geometry:Array.from(w.querySelectorAll('nd')).map(n=>nodes.get(n.getAttribute('ref'))).filter(Boolean)})))}
function coordinateBounds(features){let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity;function visit(c){if(!Array.isArray(c))return;if(typeof c[0]==='number'&&typeof c[1]==='number'){if(!Number.isFinite(c[0])||!Number.isFinite(c[1])||Math.abs(c[0])>180||Math.abs(c[1])>80)throw Error('Coordenadas inválidas. Usa WGS84 longitud/latitud.');minx=Math.min(minx,c[0]);maxx=Math.max(maxx,c[0]);miny=Math.min(miny,c[1]);maxy=Math.max(maxy,c[1]);}else c.forEach(visit)}features.forEach(f=>visit(f.geometry.coordinates));if(!Number.isFinite(minx))throw Error('No hay geometrías válidas.');return [miny,minx,maxy,maxx]}

function asTile(features){
  let items=[];
  function add(geometry,p){
    const c=geometry.coordinates,ty=geometry.type;
    if(ty==='MultiPolygon'){for(const coords of c)add({type:'Polygon',coordinates:coords},p);return}
    const type=ty==='Polygon'?3:ty.endsWith('Point')?1:2;
    const lines=(ty==='Point'?[[c]]:ty==='MultiPoint'?c.map(v=>[v]):ty==='LineString'?[c]:c).map(a=>a.map(world));
    let kind=p.atlasKind;
    if(!['water','river','stream','building','place','green','sand','town','peak','street','streetName','artery','rail','path','boundary','waterName','contour'].includes(kind)){
      kind=type===1?'place':p.railway?'rail':p.highway?classify('transportation',{class:p.highway})||'street':p.building?'building':p.natural==='water'||p.water||p.waterway||p.landuse==='reservoir'?(type===3?'water':'river'):type===3?'green':(p.ele!=null||p.elevation!=null||p.contour!=null)?'contour':'street';
    }
    items.push({type,kind,p,lines});
    if(p.name&&['artery','street'].includes(kind))items.push({type,kind:'streetName',p,lines});
  }
  for(let f of features)add(f.geometry,f.properties||{});
  return {items};
}
function geoJSON(plate){
  if(plate.original)return plate.original;
  const output=[];
  for(const tile of plate.tiles)for(const item of tile.items){
    const {type,p,kind,lines}=item,properties={...p,atlasKind:kind};
    let runs=lines.map(line=>line.map(pt=>geo(pt).map(x=>+x.toFixed(7))));
    function feature(type,coordinates){
      output.push({type:'Feature',properties,geometry:{type,coordinates}});
    }
    if(type===1){for(const r of runs)feature('Point',r[0])}
    else if(type===2)feature(runs.length===1?'LineString':'MultiLineString',runs.length===1?runs[0]:runs);
    else{
      let polygons=[];
      for(let ring of runs){
        let area=0;
        for(let i=1;i<ring.length;i++)area+=ring[i-1][0]*ring[i][1]-ring[i][0]*ring[i-1][1];
        if(area<0||!polygons.length)polygons.push([]);
        polygons.at(-1).push(ring.reverse());
      }
      feature(polygons.length===1?'Polygon':'MultiPolygon',polygons.length===1?polygons[0]:polygons);
    }
  }
  return output;
}
