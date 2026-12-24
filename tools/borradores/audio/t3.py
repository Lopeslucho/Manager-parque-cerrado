import sys; sys.path.insert(0,'/tmp/claude-0/s/446207330628/scratchpad/audio/tools')
import tts, asr, numpy as np, soundfile as sf, time
try:
    import pyworld; print('pyworld ok')
except Exception as e: print(e)
for steps in (8,16,24):
    t=time.time(); a,sr=tts.say('super','No tengo tracción atrás, el auto se va de cola en cada salida.',8,1.1,steps); print(steps,round(time.time()-t,2),round(len(a)/sr,2),asr.asr(a,sr))
for tx in ['<breath> ¡Vamos! ¡Qué carrera, muchachos!','<sigh> Se terminó. Perdón, equipo.','¡Vamos! <laugh> ¡Lo hicimos!','P uno. ¡P uno!','Pe uno. ¡Pe uno!','1,3','Uno coma tres.','Vuelta 24.','Doce segundos.','DRS, ERS, VSC.','Box, box.','Copiado.','Sí.']:
    for sid in (8,):
        a,sr=tts.say('super',tx,sid,1.05,12); r=np.sqrt(np.convolve(a**2,np.ones(2205)/2205,'same')); print(repr(tx),sid,round(len(a)/sr,2),'pico',round(abs(a).max(),2),'activo',round((r>0.01).mean(),2),asr.asr(a,sr),flush=True)
        sf.write('/tmp/claude-0/s/446207330628/scratchpad/audio/test/t3_%s.wav'%tx[:10].replace('/','').replace(' ','_').replace('<','').replace('>',''),a,sr)
