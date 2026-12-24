// Arma y comprime el glb a partir del volcado de export_car.py
//   GLTFT=<carpeta con node_modules de @gltf-transform> node pack.mjs <carpeta temporal> <salida.glb> [nombre]
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
const [, , dir, out, base = 'car'] = process.argv;
const req = createRequire(process.env.GLTFT + '/x.js');
const imp = (n) => import(pathToFileURL(req.resolve(n)).href).then((m) => (m.default && !m.Document && !m.quantize && !m.EXTMeshoptCompression && !m.MeshoptEncoder ? m.default : m));
const { Document, NodeIO, Logger, Verbosity } = await imp('@gltf-transform/core');
const { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMaterialsClearcoat, KHRMaterialsEmissiveStrength } = await imp('@gltf-transform/extensions');
const { quantize, reorder } = await imp('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptDecoder } = await imp('meshoptimizer');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;

const man = JSON.parse(fs.readFileSync(`${dir}/${base}.json`));
const bin = fs.readFileSync(`${dir}/${base}.bin`); const ab = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length);
const doc = new Document().setLogger(new Logger(Verbosity.ERROR)); const buf = doc.createBuffer(); const scene = doc.createScene('auto');
const cc = doc.createExtension(KHRMaterialsClearcoat); const es = doc.createExtension(KHRMaterialsEmissiveStrength);
const M = {
  livery: { c: [0.9, 0.9, 0.92], r: 0.34, m: 0, cc: 1, ccr: 0.04 }, carbon: { c: [0.022, 0.023, 0.026], r: 0.42, m: 0, cc: 0.35, ccr: 0.18 },
  tyre: { c: [0.02, 0.02, 0.021], r: 0.82, m: 0 }, tyre_band: { c: [0.8, 0.02, 0.02], r: 0.6, m: 0 }, rim: { c: [0.05, 0.051, 0.056], r: 0.36, m: 0.6 },
  metal: { c: [0.55, 0.55, 0.56], r: 0.3, m: 1 }, halo: { c: [0.02, 0.021, 0.024], r: 0.32, m: 0, cc: 0.7, ccr: 0.08 }, glass: { c: [0.02, 0.025, 0.03], r: 0.05, m: 0, cc: 1, ccr: 0.02 },
  visor: { c: [0.02, 0.02, 0.03], r: 0.08, m: 0.4, cc: 1, ccr: 0.02 }, helmet: { c: [0.75, 0.75, 0.72], r: 0.28, m: 0, cc: 1, ccr: 0.03 }, suit: { c: [0.05, 0.06, 0.1], r: 0.88, m: 0 },
  rain_light: { c: [0.35, 0.01, 0.01], r: 0.35, m: 0, e: [1, 0.02, 0.01], ei: 1 }, endplate_light: { c: [0.35, 0.01, 0.01], r: 0.35, m: 0, e: [1, 0.02, 0.01], ei: 1 }, glow_brake: { c: [0.03, 0.02, 0.02], r: 0.6, m: 0.2, e: [0, 0, 0], ei: 1 },
  body_paint: { c: [0.85, 0.85, 0.87], r: 0.3, m: 0, cc: 1, ccr: 0.03 }, light_bar: { c: [0.5, 0.2, 0.0], r: 0.2, m: 0, e: [1, 0.45, 0.02], ei: 1 }, headlight: { c: [0.8, 0.8, 0.85], r: 0.08, m: 0.2, cc: 1, ccr: 0.02 }, black: { c: [0.015, 0.015, 0.016], r: 0.55, m: 0 },
};
const mats = {};
const mat = (n) => (mats[n] ??= (() => {
  const d = M[n]; const m = doc.createMaterial(n).setBaseColorFactor([...d.c, 1]).setRoughnessFactor(d.r).setMetallicFactor(d.m);
  if (d.cc) m.setExtension('KHR_materials_clearcoat', cc.createClearcoat().setClearcoatFactor(d.cc).setClearcoatRoughnessFactor(d.ccr));
  if (d.e) { m.setEmissiveFactor(d.e); m.setExtension('KHR_materials_emissive_strength', es.createEmissiveStrength().setEmissiveStrength(d.ei)); }
  return m;
})());
const f32 = ([o, n]) => new Float32Array(ab.slice(o, o + n * 4)); const u32 = ([o, n]) => new Uint32Array(ab.slice(o, o + n * 4));
const SUF = ['', '_1', '_2']; const rad = Math.PI / 180;
for (const [l, lod] of man.lods.entries()) {
  const root = doc.createNode(`LOD${l}`); scene.addChild(root);
  if (l === 0 && man.points) root.setExtras({ puntos: man.points });
  const nodes = {}; const abs = {};
  const used = new Set(); for (const p of lod.prims) { let n = p.node; while (n) { used.add(n); n = lod.nodes[n].parent; } }
  for (const [n, d] of Object.entries(lod.nodes)) {
    if (!used.has(n)) continue;
    const g = doc.createNode(n + SUF[l]); nodes[n] = g; abs[n] = d.pos;
    const pp = d.parent ? abs[d.parent] : [0, 0, 0]; const par = d.parent ? nodes[d.parent] : root;
    g.setTranslation(d.pos.map((v, i) => v - pp[i])); par.addChild(g);
    const ex = {};
    if (man.straight?.[n] !== undefined) ex.straightDeg = man.straight[n];
    if (n.startsWith('hub_') && man.camber) { const s = n.endsWith('L') ? 1 : -1; const a = (n.includes('_F') ? man.camber[0] : man.camber[1]) * rad * s; g.setRotation([0, 0, Math.sin(a / 2), Math.cos(a / 2)]); }
    if (Object.keys(ex).length) g.setExtras(ex);
  }
  // la columna de direccion: el montaje se inclina, el hijo gira en Z local
  let tilt = null;
  if (nodes.steering_mount && man.steerTilt) { const a = man.steerTilt * rad; nodes.steering_mount.setRotation([Math.sin(a / 2), 0, 0, Math.cos(a / 2)]); tilt = -a; }
  for (const p of lod.prims) {
    const pos = f32(p.pos), nor = f32(p.nor);
    if (tilt !== null && (p.node === 'steering' || p.node === 'hands')) {
      const c = Math.cos(tilt), s = Math.sin(tilt);
      for (const A of [pos, nor]) for (let i = 0; i < A.length; i += 3) { const y = A[i + 1], z = A[i + 2]; A[i + 1] = y * c - z * s; A[i + 2] = y * s + z * c; }
    }
    const acc = (arr, t) => doc.createAccessor().setType(t).setArray(arr).setBuffer(buf);
    const prim = doc.createPrimitive().setAttribute('POSITION', acc(pos, 'VEC3')).setAttribute('NORMAL', acc(nor, 'VEC3'))
      .setAttribute('TEXCOORD_0', acc(f32(p.uv0), 'VEC2')).setAttribute('TEXCOORD_1', acc(f32(p.uv1), 'VEC2')).setIndices(acc(u32(p.idx), 'SCALAR')).setMaterial(mat(p.mat));
    const name = `${p.node}${SUF[l]}__${p.mat}`;
    const mesh = doc.createMesh(name).addPrimitive(prim);
    nodes[p.node].addChild(doc.createNode(name).setMesh(mesh));
  }
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
await io.write(out.replace('.glb', '.raw.glb').replace(/.*\//, `${dir}/`), doc);
await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(out, doc);
console.log(out, fs.statSync(out).size);
