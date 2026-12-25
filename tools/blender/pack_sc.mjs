// Comprime un glb de Blender (meshopt + cuantizacion). GLTFT=<carpeta npm> node pack_sc.mjs entrada.glb salida.glb
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import fs from 'node:fs';
const [, , ent, sal] = process.argv, req = createRequire(process.env.GLTFT + '/x.js'), imp = (n) => import(pathToFileURL(req.resolve(n)).href);
const { NodeIO, Logger, Verbosity } = await imp('@gltf-transform/core'), { ALL_EXTENSIONS, EXTMeshoptCompression } = await imp('@gltf-transform/extensions'), { quantize, reorder, weld, dedup, prune } = await imp('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = await imp('meshoptimizer');
await MeshoptEncoder.ready; await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), doc = await io.read(ent); doc.setLogger(new Logger(Verbosity.ERROR));
await doc.transform(dedup(), weld(), prune({ keepAttributes: false }), reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER }); await io.write(sal, doc);
let t = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) t += p.getIndices().getCount() / 3; console.log(sal, fs.statSync(sal).size, 'tris', t, doc.getRoot().listNodes().map((n) => n.getName()).join(' '));
