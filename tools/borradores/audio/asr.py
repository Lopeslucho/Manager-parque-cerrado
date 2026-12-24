import sherpa_onnx, glob, numpy as np
from scipy.signal import resample_poly
from math import gcd
D='/tmp/claude-0/s/446207330628/scratchpad/audio/dl/'
_r=None
def rec():
    global _r
    if _r is None:
        d=glob.glob(D+'sherpa-onnx-nemo-parakeet*/*/')[0]
        _r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',joiner=d+'joiner.int8.onnx',tokens=d+'tokens.txt',model_type='nemo_transducer',num_threads=2)
    return _r
def asr(a,sr):
    a=np.asarray(a,dtype=np.float32)
    if sr!=16000:
        g=gcd(16000,sr); a=resample_poly(a,16000//g,sr//g).astype(np.float32)
    a=np.concatenate([np.zeros(4000,np.float32),a,np.zeros(6000,np.float32)])
    s=rec().create_stream(); s.accept_waveform(16000,a); rec().decode_stream(s); return s.result.text
def f0(a,sr):
    # autocorrelación simple por tramas
    from scipy.signal import resample_poly
    x=resample_poly(a,16000//gcd(16000,sr),sr//gcd(16000,sr)); n=1024; out=[]
    for i in range(0,len(x)-n,320):
        w=x[i:i+n]*np.hanning(n)
        if np.sqrt(np.mean(w**2))<0.02: continue
        F=np.fft.rfft(w,4096); r=np.fft.irfft(np.abs(F)**2); r/=r[0]+1e-9
        lo,hi=16000//400,16000//65; k=lo+np.argmax(r[lo:hi]); 
        if r[k]>0.5: out.append(16000/k)
    return np.array(out)
