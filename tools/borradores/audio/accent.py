import sys; sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/audio/tools')
import tts, asr, numpy as np
from scipy.signal import stft
def fric(a,sr):
    f,t,Z=stft(a,sr,nperseg=int(sr*.02),noverlap=int(sr*.015)); P=np.abs(Z)**2
    tot=P[(f>150)&(f<9000)].sum(0); 
    hb=P[(f>4500)&(f<9000)].sum(0); mb=P[(f>2200)&(f<4200)].sum(0); lb=P[(f>150)&(f<1200)].sum(0)
    # nivel hf máximo (percentil) relativo al pico vocálico, y centroide de las tramas fricativas
    ref=np.percentile(tot,95); m=(hb+mb>3*lb)&(tot>1e-3*ref)
    if m.sum()<2: return -99,0
    c=(P[:,m]*f[:,None])[ (f>1500)].sum()/P[:,m][f>1500].sum()
    return 10*np.log10(np.percentile(tot[m],80)/ref),c
which=sys.argv[1]
V=[('super',i) for i in (0,2,4,5,6,7,8,9)] if which=='s' else [('vits-piper-es_AR-daniela-high',0),('vits-piper-es_MX-claude-high',0),('vits-piper-es_MX-ald-medium',0),('vits-piper-es_ES-davefx-medium',0),('vits-piper-es_ES-sharvard-medium',0),('kokoro',29),('kokoro',53)]
T={'s':'La casa. La casa pasa. Una casa.','z':'La caza. La caza paza. Una caza.','ll':'La calle allá. Una valla amarilla. Ya llega.','sh':'La cashe ashá. Una vasha amarisha. Sha shega.'}
for e,i in V:
    r=[]
    for k,x in T.items():
        a,sr=tts.say(e,x,i); l,c=fric(a,sr); r.append(f'{k}: {l:.0f}dB {c:.0f}Hz')
    a,sr=tts.say(e,'Ya empieza la shuvia, sho shego ashá con la goma amarisha.' ,i); print(e[-14:],i,' | '.join(r),'|',(asr.asr(a,sr) if which=='s' else ''),flush=True)
