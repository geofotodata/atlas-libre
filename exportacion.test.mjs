// Ejecutar desde la carpeta del proyecto con node --test exportacion.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const html = read('index.html');
const dpiMenu = html.match(/<select id="dpi">([\s\S]*?)<\/select>/)[1];
const options = [...dpiMenu.matchAll(/<option value="(\d+)"/g)].map(m => ({value: m[1]}));
const ui = {dpi: {options}, which: {value: 'one'}, format: {}};
const state = {
  lat: 37.807645, lon: -122.300415, angle: 20, span: 0.24,
  title: 'West Oakland', subtitle: 'California', note: 'Ñuñoa · San José de Maipo',
  frame: 'double', count: 1, index: 0, theme: 'engrave', weight: 1,
  marker: null, scale: true, north: true, coords: true, grid: true,
  roads: true, buildings: true, water: true, labels: true, parks: true,
  contours: true, labelFace: 'alegreya'
};

// La web carga estos scripts clásicos en un único ámbito. Solo simulamos
// los controles necesarios para actualizar la vista previa sin un navegador.
const context = createContext({
  state, document: {getElementById: id => ui[id] ??= {}},
  TextDecoder, TextEncoder, Blob, Response, btoa,
  fetch: async file => new Response(readFileSync(new URL(file, import.meta.url)))
});
for (const file of ['cartografia.js', 'importar.js', 'tipos.js', 'grabado.js', 'exportar.js']) {
  runInContext(read(file), context, {filename: file});
}
const atlas = runInContext(`({
  asTile, plan, svgPlate, partSVG, fontSet, fontFiles, embeddedFonts, zipFiles,
  updateResolution(dpi) { requestedDPI = dpi; updatePreview(false); }
})`, context);
const plate = {
  tiles: [atlas.asTile(JSON.parse(read('demo.json')).features)],
  source: '© OpenStreetMap contributors'
};
const sizes = {A0:[841,1189], A1:[594,841], A2:[420,594], A3:[297,420], A4:[210,297]};

function* layouts() {
  for (const [size, mm] of Object.entries(sizes)) {
    for (const orientation of ['portrait', 'landscape']) {
      const [width, height] = orientation === 'portrait' ? mm : [...mm].reverse();
      for (const basis of ['final', 'sheet']) {
        for (const cut of [1, 2]) {
          const factor = basis === 'sheet' ? 1 : 1 / cut;
          yield {size, orientation, basis, cut, pw: width * factor, ph: height * factor};
        }
      }
    }
  }
}

test('Tipos de letra, medidas y continuidad de los cortes SVG', () => {
  let cases = 0;
  for (const layout of layouts()) {
    for (const face of Object.keys(atlas.fontSet)) {
      const s = {...state, ...layout, face};
      const {pw, ph, cut} = layout;
      const plan = atlas.plan(s);
      assert.deepEqual([plan.pw, plan.ph, plan.w, plan.h], [pw, ph, pw*cut, ph*cut]);
      assert.equal(plan.pages.length, cut*cut);
      const svg = atlas.svgPlate(plate, s, 'source_');
      assert.ok(svg.includes(atlas.fontSet[face].name));
      assert.ok(svg.includes('Alegreya Sans'));
      const view = str => str.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
      const [, , w, h] = view(svg);
      for (const [i, page] of plan.pages.entries()) {
        const piece = atlas.partSVG(svg, s, page, 'al'+i);
        assert.ok(piece.includes('width="'+pw+'mm" height="'+ph+'mm"'));
        assert.deepEqual(view(piece), [(i%cut)*w/cut, Math.floor(i/cut)*h/cut, w/cut, h/cut]);
        assert.doesNotMatch(piece, /NaN|Infinity|url\(#source_/);
      }
      cases++;
    }
  }
  assert.equal(cases, 200);
});

test('Resolución JPG y PNG al cambiar de tamaño en computador y pantalla táctil', () => {
  const resolutions = [96, 150, 200, 300];
  assert.deepEqual(options.map(o => Number(o.value)), resolutions);
  let cases = 0;
  for (const touch of [true, false]) {
    context.matchMedia = () => ({matches: touch});
    const maxPixels = touch ? 15900000 : 50000000;
    for (const layout of layouts()) {
      Object.assign(state, layout);
      const pixels = (mm, dpi) => Math.round(mm * dpi / 25.4);
      for (const format of ['jpg', 'png']) {
        ui.format.value = format;
        for (const requested of resolutions) {
          const expected = resolutions.filter(dpi => dpi <= requested &&
            pixels(layout.pw, dpi) * pixels(layout.ph, dpi) <= maxPixels).at(-1);
          // Repetir la actualización detecta opciones que pierden su valor al cambiar el texto.
          atlas.updateResolution(requested);
          atlas.updateResolution(requested);
          assert.equal(Number(ui.dpi.value), expected);
          assert.ok(ui.dimensions.textContent.includes(
            pixels(layout.pw, expected)+' × '+pixels(layout.ph, expected)+' px'));
          assert.equal(ui.save.textContent.includes('ZIP'), layout.cut === 2);
          cases++;
        }
      }
    }
  }
  assert.equal(cases, 640);
});

test('Las cinco familias se pueden incrustar desde sus archivos locales', async () => {
  for (const face of Object.keys(atlas.fontSet)) {
    const fonts = await atlas.fontFiles({face, labelFace: 'same'});
    assert.ok(fonts.some(f => f.style === 'normal'));
    assert.ok(fonts.some(f => f.style === 'italic'));
    const style = atlas.embeddedFonts(fonts);
    assert.equal(style.match(/data:font\/ttf;base64,/g).length, fonts.length);
  }
});

test('Un A2 se reparte en cuatro SVG A4 dentro de un solo ZIP', async () => {
  const s = {...state, size: 'A2', orientation: 'portrait', cut: 2, basis: 'final', face: 'fell'};
  const svg = atlas.svgPlate(plate, s, 'source_');
  const files = atlas.plan(s).pages.map((page, i) => ({
    name: 'cuarto-'+(i+1)+'.svg',
    blob: new Blob([atlas.partSVG(svg, s, page, 'al'+i)])
  }));
  const zip = Buffer.from(await (await atlas.zipFiles(files)).arrayBuffer());
  const end = zip.length - 22;
  assert.equal(zip.readUInt32LE(end), 0x06054b50);
  assert.equal(zip.readUInt16LE(end+10), 4);
  let offset = zip.readUInt32LE(end+16);
  for (const file of files) {
    assert.equal(zip.readUInt32LE(offset), 0x02014b50);
    const length = zip.readUInt16LE(offset+28);
    assert.equal(zip.toString('utf8', offset+46, offset+46+length), file.name);
    const local = zip.readUInt32LE(offset+42);
    const data = local + 30 + zip.readUInt16LE(local+26) + zip.readUInt16LE(local+28);
    const piece = zip.toString('utf8', data, data+zip.readUInt32LE(offset+24));
    assert.equal(piece, await file.blob.text());
    assert.ok(piece.includes('width="210mm" height="297mm"'));
    offset += 46 + length + zip.readUInt16LE(offset+30) + zip.readUInt16LE(offset+32);
  }
  assert.equal(offset, end);
});

test('El modo del editor respeta el sistema, recuerda la elección y conserva el SVG', () => {
  const s = {...state, size: 'A2', orientation: 'portrait', face: 'fell', theme: 'engrave'};
  const lightMap = atlas.svgPlate(plate, s);
  const events = {};
  const listen = (name, callback) => { events[name] = callback; };
  const system = {matches: true, addEventListener: listen};
  const saved = new Map();
  const storage = {
    getItem: key => saved.get(key),
    setItem: (key, value) => saved.set(key, value),
    removeItem: key => saved.delete(key)
  };
  function load(localStorage) {
    const root = {dataset: {}};
    const controls = {
      appearance: {querySelector: () => ({}), setAttribute(name, value) { this[name] = value; }},
      systemAppearance: {}
    };
    const page = createContext({
      localStorage,
      window: {matchMedia: () => system, addEventListener: listen},
      document: {documentElement: root, querySelector: () => ({}),
        getElementById: id => controls[id], addEventListener: listen}
    });
    runInContext(read('apariencia.js'), page);
    events.DOMContentLoaded();
    return {...controls, mode: () => root.dataset.appearance};
  }
  let tab = load(storage);
  assert.equal(tab.mode(), 'dark');
  assert.equal(tab.appearance['aria-label'], 'Activar modo claro');
  tab.appearance.onclick();
  assert.equal(tab.mode(), 'light');
  tab = load(storage);
  assert.equal(tab.mode(), 'light');
  tab.systemAppearance.onclick();
  assert.equal(tab.mode(), 'dark');
  assert.equal(saved.size, 0);
  system.matches = false;
  events.change();
  assert.equal(tab.mode(), 'light');
  tab = load(undefined);
  tab.appearance.onclick();
  assert.equal(tab.mode(), 'dark');
  assert.equal(atlas.svgPlate(plate, s), lightMap);
});

test('Nocturno mantiene el fondo y los textos claros en las cuatro hojas', () => {
  const s = {...state, theme: 'night', face: 'fell', size: 'A2', orientation: 'portrait',
    cut: 2, basis: 'final', marker: [state.lon, state.lat]};
  const svg = atlas.svgPlate(plate, s, 'source_');
  for (const page of atlas.plan(s).pages) {
    const piece = atlas.partSVG(svg, s, page, 'al'+page.index);
    assert.ok(piece.includes('fill="#0e1b2b"'));
    assert.ok(piece.includes('fill="#ffedca"'));
    assert.ok(piece.includes('fill="#ffac80"'));
    assert.doesNotMatch(piece, /NaN|Infinity|url\(#source_/);
  }
});

test('El título y el texto superior son independientes y no se repiten en la cartela', () => {
  const {upperLine, cartouche, geometry, themes} = runInContext('({upperLine,cartouche,geometry,themes})', context);
  const map = {...state, title: 'Santiago', heading: 'Atlas Libre', size: 'A2',
    orientation: 'portrait', theme: 'night', face: 'fell', cut: 2, basis: 'final'};
  const render = values => cartouche({...map, ...values}, geometry(map), themes.night);
  assert.match(render({}), />Atlas Libre<.*>Santiago</);
  assert.equal((render({title: 'Atlas Libre'}).match(/>Atlas Libre</g) || []).length, 1);
  assert.equal(upperLine({...map, title: '  ATLAS   libre '}), '');
  assert.equal(upperLine({...map, heading: ''}), '');
  assert.equal(upperLine({...map, count: 3, index: 1, heading: 'Mi viaje'}), 'Mi viaje · Lámina II de III');
  assert.doesNotMatch(render({heading: ''}), /Atlas Libre/);
  assert.match(render({title: 'Mi Ñuñoa', heading:'Recuerdos'}), />Recuerdos<.*>Mi Ñuñoa</);
  const custom = {...map, title: 'San José & Pirque <2026>', heading: 'Álbum de viaje'};
  const svg = atlas.svgPlate(plate, custom, 'source_');
  for (const page of atlas.plan(custom).pages) {
    const piece = atlas.partSVG(svg, custom, page, 'al'+page.index);
    assert.ok(piece.includes('<title>San José &amp; Pirque &lt;2026&gt;</title>'));
    assert.ok(piece.includes('>Álbum de viaje</text>'));
    assert.doesNotMatch(piece, /Atlas Libre|<2026>|NaN/);
  }
  const long = render({title: 'M'.repeat(54), heading: 'Ñ'.repeat(34)});
  assert.ok(Number(long.match(/y="80" font-size="([\d.]+)"/)[1]) < 12);
  assert.doesNotMatch(long, /NaN|Infinity/);
});

test('Se puede tocar el título o el texto superior en todos los tamaños y orientaciones', () => {
  const {geometry,cartoucheBox,titleHit}=runInContext('({geometry,cartoucheBox,titleHit})', context);
  for (const layout of layouts()) {
    const g = geometry(layout);
    const {x,y} = cartoucheBox(g);
    for (const width of [180, 310, 600, 1140]) {
      assert.equal(titleHit(g, [x,y+34], width/g.w), 'heading');
      assert.equal(titleHit(g, [x,y+80], width/g.w), 'title');
      assert.equal(titleHit(g, [x+240,y+80], width/g.w), null);
      assert.equal(titleHit(g, [g.w/2,g.h/2], width/g.w), null);
    }
  }
});
