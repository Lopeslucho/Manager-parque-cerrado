import sys,time; sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/audio/tools')
import tts, soundfile as sf
T="Box, box esta vuelta. Ponemos el duro, atento a la entrada y cuidá la línea blanca."
s=tts.super3(); print('super speakers',s.num_speakers,s.sample_rate)
L=[('super',i) for i in range(10)]+[('vits-piper-es_AR-daniela-high',0),('vits-piper-es_MX-claude-high',0),('vits-piper-es_MX-ald-medium',0),('vits-piper-es_ES-davefx-medium',0),('vits-piper-es_ES-sharvard-medium',0),('vits-piper-es_ES-sharvard-medium',1),('kokoro',28),('kokoro',29),('kokoro',53)]
for e,i in L:
    t=time.time(); 
    try:
        a,sr=tts.say(e,T,i); sf.write(f'/tmp/claude-0/s/446207330628/scratchpad/audio/test/{e}_{i}.wav',a,sr); print(e,i,sr,len(a)/sr,round(time.time()-t,2))
    except Exception as x: print(e,i,'ERR',x)
