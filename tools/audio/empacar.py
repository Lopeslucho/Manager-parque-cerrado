#!/usr/bin/env python3
"""Comprime y arma public/audio: efectos.pak, voz/<persona>.pak, lazos, música e indice.json (formato en src/audio/tipos.ts).
   Uso: empacar.py <trabajo>   con <trabajo>/{fx,voz/<persona>,musica}/*.wav   Todo sale en Ogg Opus: respeta el largo exacto, y por eso los bucles cierran."""
import sys, os, glob, json, subprocess, tempfile
import numpy as np, soundfile as sf
W=sys.argv[1]; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/audio'); os.makedirs(D+'/voz',exist_ok=True)
LAZOS={'publico','rumor','lluvia','viento'}
def opus(f,kbps,extra=()):
    o=tempfile.mktemp('.ogg'); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f,'-map_metadata','-1','-fflags','+bitexact','-c:a','libopus','-b:a',f'{kbps}k','-vbr','on',*extra,o],check=True); b=open(o,'rb').read(); os.remove(o); return b
seg=lambda f:round(sf.info(f).duration,3)
I={'v':1,'fx':{},'lazos':{},'musica':{},'voz':{}}
def pak(archivos,sal,kbps,extra=()):
    t={}; b=b''
    for k,f in archivos: x=opus(f,kbps(f) if callable(kbps) else kbps,extra); t[k]=[len(b),len(x),seg(f)]; b+=x
    open(sal,'wb').write(b); return t,len(b)
fx=[(os.path.basename(f)[:-4],f) for f in sorted(glob.glob(W+'/fx/*.wav'))]; tot={}
I['fx'],tot['efectos']=pak([x for x in fx if x[0] not in LAZOS],D+'/efectos.pak',lambda f:64 if sf.info(f).channels==1 else 96)
for k,f in fx:
    if k in LAZOS: b=opus(f,80); open(f'{D}/lazo-{k}.ogg','wb').write(b); I['lazos'][k]={'f':f'lazo-{k}.ogg','seg':seg(f)}; tot[k]=len(b)
for f in sorted(glob.glob(W+'/musica/*.wav')): k=os.path.basename(f)[:-4]; b=opus(f,104); open(f'{D}/musica-{k}.ogg','wb').write(b); I['musica'][k]={'f':f'musica-{k}.ogg','seg':seg(f),'lazo':k not in ('podio','derrota')}; tot['m-'+k]=len(b)
for d in sorted(glob.glob(W+'/voz/*/')):
    p=os.path.basename(d[:-1]); a=[(os.path.basename(f)[:-4],f) for f in sorted(glob.glob(d+'*.wav'))]
    if a: I['voz'][p],tot['v-'+p]=pak(a,f'{D}/voz/{p}.pak',26,('-application','voip','-ac','1'))
json.dump(I,open(D+'/indice.json','w'),ensure_ascii=False,separators=(',',':')); print({k:f'{v/1024:.0f}K' for k,v in tot.items()},'total %.1f MB'%(sum(tot.values())/1e6))
