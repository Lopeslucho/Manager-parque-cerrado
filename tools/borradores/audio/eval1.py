import sys,glob; sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/audio/tools')
import asr, soundfile as sf, numpy as np
for f in sorted(glob.glob('/tmp/claude-0/s/446207330628/scratchpad/audio/test/*.wav')):
    a,sr=sf.read(f); p=asr.f0(a,sr); n=len(a); S=np.abs(np.fft.rfft(a))**2; fr=np.fft.rfftfreq(n,1/sr); hf=10*np.log10(S[(fr>4000)&(fr<8000)].sum()/S[(fr>200)&(fr<4000)].sum())
    st=12*np.log2(p/np.median(p)) if len(p) else np.zeros(1)
    print(f.split('/')[-1][:36].ljust(36),'F0 %.0f sd %.1f st | hf %.1f dB |'%(np.median(p),np.std(st),hf),asr.asr(a,sr))
