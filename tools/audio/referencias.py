#!/usr/bin/env python3
"""Inventa las voces de referencia con VoxCPM2 (Apache-2.0) desde una descripción EN INGLÉS (en español la ignora). Los pedidos están en referencias.json;
   los estilos (urgente, euforia, calma, enojo) se piden sobre la voz de base. Sólo hace lo que falta. Ocupa ~6,5 GB y tarda ~50 s por frase sin placa.
   Las 30 referencias en uso ya están en refs/: esto sirve para sumar o cambiar voces. Uso: referencias.py <modelo VoxCPM2> <salida>"""
import sys, os, json, numpy as np, soundfile as sf, torch
if not hasattr(torch.jit,'script'): torch.jit.script=lambda f=None,*a,**k:(f if f is not None else (lambda g:g)) # torch 2.16 lo sacó
torch.set_num_threads(2)
from voxcpm import VoxCPM
MOD,OUT=sys.argv[1:3]; J=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'referencias.json'))); os.makedirs(OUT,exist_ok=True)
m=VoxCPM.from_pretrained(MOD,load_denoiser=False,optimize=False)
for j in J: # las de base van primero en el archivo
    f=f"{OUT}/{j['id']}.wav"
    if os.path.exists(f): continue
    torch.manual_seed(j['seed']); k={'reference_wav_path':f"{OUT}/{j['ref']}.wav"} if j.get('ref') else {}
    w=np.asarray(m.generate(text=f"({j['style']})"+j['text'],cfg_value=j['cfg'],inference_timesteps=j['steps'],retry_badcase=False,max_len=90,**k),dtype=np.float32).squeeze()
    w=w/np.abs(w).max()*.8; e=np.where(np.abs(w)>.02)[0]; sr=m.tts_model.sample_rate; sf.write(f,w[max(0,e[0]-sr//50):e[-1]+sr//20],sr); print(j['id'],'%.1f s'%(len(w)/sr),flush=True)
