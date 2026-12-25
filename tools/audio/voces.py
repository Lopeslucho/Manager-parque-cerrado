#!/usr/bin/env python3
"""Graba el guion con ZONOS3-Mini (Apache-2.0) a partir de referencias sintéticas propias (VoxCPM2, voz diseñada por descripción: no es nadie).
   Cada frase se transcribe y se repite con otra semilla si no se entiende. Reanuda: sólo hace lo que falta.
   Uso: voces.py <modelo ZONOS> <modelo ASR parakeet> <carpeta de referencias> <salida> [persona,persona…]
   Referencias (tools/audio/refs): <persona>.ogg o .wav y <persona>_{urgente,euforia,calma,enojo}.wav (si falta un estilo usa la de base)."""
import sys, os, json, re, time, unicodedata, numpy as np, soundfile as sf, torch
from math import gcd; from scipy.signal import resample_poly
torch.set_num_threads(2)
MZ,MA,REF,OUT=sys.argv[1:5]; PER=(sys.argv[5] if len(sys.argv)>5 else 'ing1,pil1,dir,pil2,ing3,rel,ing2,pil3,pil4').split(',')
G=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'guion.json')))
import sherpa_onnx
from transformers import AutoProcessor, Zonos3MiniForConditionalGeneration
asr=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=MA+'/encoder.int8.onnx',decoder=MA+'/decoder.int8.onnx',joiner=MA+'/joiner.int8.onnx',tokens=MA+'/tokens.txt',model_type='nemo_transducer',num_threads=2)
proc=AutoProcessor.from_pretrained(MZ); mod=Zonos3MiniForConditionalGeneration.from_pretrained(MZ,dtype=torch.bfloat16).eval()
def oir(a,sr): g=gcd(sr,16000); a=resample_poly(a,16000//g,sr//g).astype(np.float32); a=np.concatenate([np.zeros(4000,np.float32),a,np.zeros(6000,np.float32)]); s=asr.create_stream(); s.accept_waveform(16000,a); asr.decode_stream(s); return s.result.text
UNO='cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos'.split()
def llano(t):
    t=''.join(c for c in unicodedata.normalize('NFD',t.lower()) if unicodedata.category(c)!='Mn'); t=re.sub(r'\d+',lambda m:UNO[int(m[0])] if int(m[0])<23 else m[0],t); t=re.sub(r'[^a-z ]',' ',t)
    for a,b in(('vox','box'),('boxes','box'),('safeti car','safety car'),('seiftikar','safety car'),(' un ',' uno ')): t=t.replace(a,b)
    return ' '.join(t.split())
def cer(a,b):
    a,b=llano(a),llano(b); d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p,d[0]=d[0],i
        for j,y in enumerate(b,1): p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(x!=y))
    return d[-1]/max(1,len(a))
def recorta(a,sr): # saca el silencio de las puntas y nivela por la parte hablada
    w=int(sr*.01); n=len(a)//w; e=np.sqrt((a[:n*w].reshape(n,w)**2).mean(1)); ref=np.percentile(e,95); k=np.where(e>ref*.022)[0]
    if not len(k): return a,0
    i=max(0,k[0]*w-int(.025*sr)); f=min(len(a),(k[-1]+1)*w+int(.07*sr)); corte=e[-2:].max()/ref; a=a[i:f].copy(); act=e[e>ref*.15]; a*=.12/np.sqrt((act**2).mean()); pk=np.abs(a).max(); a=a if pk<.94 else np.tanh(a/pk*1.4)/np.tanh(1.4)*.94; q=int(.008*sr); a[:q]*=np.linspace(0,1,q); q=int(.03*sr); a[-q:]*=np.linspace(1,0,q); return a,corte
SERIO=re.compile('choque|trompo|toque|afuera|abandona|muro|pincha')
def refer(p,est,cl=''):
    X='.wav' if os.path.exists(f'{REF}/{p}.wav') else '.ogg'; r=f'{REF}/{p}{X}'; k=('urgente' if SERIO.search(cl) else 'euforia') if p=='rel' else 'urgente' if p=='dir' and re.match('sc|vsc|roja|amarilla|doble',cl) else 'euforia' if 'eufórico' in est else 'enojo' if re.search('furioso|alarmado|enojado',est) else 'urgente' if re.search('urgente|contento',est) else 'calma' if re.search('analítico|triste',est) else ''
    q=f'{REF}/{p}_{k}{X}'; return q if k and os.path.exists(q) else r
COD={}
def codigos(ref): # la referencia se codifica una sola vez (~30 s) y queda en disco
    if ref not in COD:
        f=ref[:-4]+'.npy'
        if not os.path.exists(f):
            from transformers.audio_utils import load_audio
            np.save(f,proc._process_audio([load_audio(ref,sampling_rate=44100)],sampling_rate=44100)[0].cpu().numpy())
        COD[ref]=torch.from_numpy(np.load(f)).long()
    return COD[ref]
def graba(txt,ref,sem):
    x=proc.apply_chat_template([{'role':'user','content':[{'type':'audio'},{'type':'text','text':txt}]}],tokenize=True,return_dict=True,processor_kwargs={'language':'es','speaker_audio_codes':[codigos(ref)]}); torch.manual_seed(sem)
    with torch.inference_mode(): o=mod.generate(**x,return_dict_in_generate=True,max_new_tokens=220)
    a=proc.decode(o.audio_sequences,o.sequences); a=a[0] if isinstance(a,(list,tuple)) else a; return np.asarray(a.float().cpu()).squeeze(),44100
log=open(OUT+'/log.jsonl','a',buffering=1); os.makedirs(OUT,exist_ok=True); t0=time.time(); hechos=0
for p in PER:
    rol='ing' if p[:3]=='ing' else 'pil' if p[:3]=='pil' else p; L=[(k,i,t) for k,v in G[rol].items() for i,t in enumerate(v,1)]
    if p in('ing2','ing3'): L+=[('muro.'+k,i,t) for k,v in G['muro'].items() for i,t in enumerate(v,1)]
    os.makedirs(f'{OUT}/{p}',exist_ok=True)
    for k,i,t in L:
        f=f'{OUT}/{p}/{k}#{i}.wav'
        if os.path.exists(f): continue
        txt,est=(t.split('|')+[''])[:2]; mejor=None
        for sem in range(4):
            a,sr=graba(txt,refer(p,est,k),100*sem+7); 
            if len(a)<sr*.2: continue
            a,corte=recorta(a,sr); d=len(a)/sr; esp=len(txt)/15; oido=oir(a,sr); c=cer(txt,oido)+(.25 if d>esp*2.2+1.2 else 0)+(.15 if corte>.25 else 0)
            if mejor is None or c<mejor[0]: mejor=(c,a,sr,oido,d,sem)
            if c<=.12: break
        c,a,sr,oido,d,sem=mejor; sf.write(f,a,sr,subtype='PCM_16'); hechos+=1; log.write(json.dumps(dict(p=p,k=k,i=i,c=round(c,2),d=round(d,2),sem=sem,txt=txt,oido=oido),ensure_ascii=False)+'\n')
        if hechos%20==0: print(p,hechos,'%.0f s'%(time.time()-t0),flush=True)
print('listo',hechos)
