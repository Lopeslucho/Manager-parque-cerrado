import sherpa_onnx, glob, numpy as np
D='/tmp/claude-0/s/446207330628/scratchpad/audio/dl/'
_c={}
def piper(name):
    if name in _c: return _c[name]
    d=f'{D}{name}/{name}/'; onnx=glob.glob(d+'*.onnx')[0]
    v=sherpa_onnx.OfflineTtsVitsModelConfig(model=onnx,lexicon='',data_dir=d+'espeak-ng-data',tokens=d+'tokens.txt',noise_scale=0.75,noise_scale_w=0.85)
    m=sherpa_onnx.OfflineTtsModelConfig(vits=v,num_threads=2); _c[name]=sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=m)); return _c[name]
def super3():
    if 's' in _c: return _c['s']
    d=glob.glob(D+'sherpa-onnx-supertonic*/*/')[0]
    s=sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=d+'duration_predictor.int8.onnx',text_encoder=d+'text_encoder.int8.onnx',vector_estimator=d+'vector_estimator.int8.onnx',vocoder=d+'vocoder.int8.onnx',tts_json=d+'tts.json',unicode_indexer=d+'unicode_indexer.bin',voice_style=d+'voice.bin')
    _c['s']=sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=s,num_threads=2))); return _c['s']
def kokoro():
    if 'k' in _c: return _c['k']
    d=D+'kokoro-multi-lang-v1_0/kokoro-multi-lang-v1_0/'
    k=sherpa_onnx.OfflineTtsKokoroModelConfig(model=d+'model.onnx',voices=d+'voices.bin',tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data',lang='es')
    _c['k']=sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=k,num_threads=2))); return _c['k']
def say(engine,text,sid=0,speed=1.0,steps=16,sil=0.2):
    if engine=='super':
        g=sherpa_onnx.GenerationConfig(); g.sid=sid; g.speed=speed; g.num_steps=steps; g.silence_scale=sil; g.extra={'lang':'es'}
        a=super3().generate(text,g)
    elif engine=='kokoro': a=kokoro().generate(text,sid=sid,speed=speed)
    else: a=piper(engine).generate(text,sid=sid,speed=speed)
    return np.array(a.samples,dtype=np.float32),a.sample_rate
