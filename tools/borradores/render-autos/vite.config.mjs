import { fileURLToPath } from 'node:url';
const r=(p)=>'/home/user/manager-parque-cerrado/'+p;
export default { root:'/home/user/manager-parque-cerrado', base:'/', cacheDir:'/tmp/claude-0/s/446207330628/scratchpad/render-autos/vite', logLevel:'warn', server:{port:5377,strictPort:true,host:'127.0.0.1',hmr:false,watch:{ignored:['**/*']}},
 resolve:{alias:{'@core':r('src/core'),'@render':r('src/render'),'@audio':r('src/audio'),'@ui':r('src/ui'),'@app':r('src/app')}}, optimizeDeps:{include:['three','three/examples/jsm/loaders/GLTFLoader.js','three/examples/jsm/libs/meshopt_decoder.module.js','postprocessing','n8ao'],entries:[]} };
