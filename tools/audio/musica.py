#!/usr/bin/env python3
"""Música original del juego, compuesta y tocada por código. Todas comparten un motivo (re-la-sol-fa / mi-fa-re, en 3-3-2, el pulso del tango).
   Uso: musica.py <salida> [pista]   Los bucles cierran exactos: lo que resuena al final se suma al principio, y la sala es convolución circular."""
import sys, os, zlib, functools, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter
SR=48000; out=sys.argv[1]; solo=sys.argv[2:] ; os.makedirs(out,exist_ok=True)
N={'c':0,'d':2,'e':4,'f':5,'g':7,'a':9,'b':11}
def m(s): # «d4», «bb3», «f#4» → MIDI
    k=N[s[0]]; o=int(s[-1]); k+=(-s.count('b',1)+s.count('#')); return 12*(o+1)+k
hz=lambda n:440*2**((n-69)/12)
def filt(x,f,t='low',o=2): return sosfilt(butter(o,np.array(f)/(SR/2),t,output='sos'),x,axis=0)
class Pista:
    def __init__(s,bpm,compases,semilla,tiempos=4,cola=0): s.b=60/bpm; s.ct=tiempos; s.L=int(round(compases*tiempos*s.b*SR)); s.cola=int(cola*SR); s.n=s.L+s.cola; s.bus={}; s.R=np.random.default_rng(semilla); s.cache={}
    def add(s,bus,x,t,g=1.,pan=0.): # t en tiempos
        y=s.bus.setdefault(bus,np.zeros((s.n,2),np.float32)); i=int(round(t*s.b*SR)); x2=x if x.ndim==2 else np.stack([x*np.sqrt(.5*(1-pan)),x*np.sqrt(.5*(1+pan))],1)*1.414
        if s.cola: i=max(0,i); x2=x2[:max(0,s.n-i)]; y[i:i+len(x2)]+=g*x2
        else:
            i%=s.n; k=0
            while k<len(x2): q=min(len(x2)-k,s.n-i); y[i:i+q]+=g*x2[k:k+q]; k+=q; i=0
    def sala(s,bus,seg=2.2,mez=.3,brillo=4500,pre=.018):
        x=s.bus[bus]; n=int(SR*seg*1.4); R=np.random.default_rng(zlib.crc32(bus.encode())); ir=R.standard_normal((n,2))*np.exp(-np.arange(n)/SR*6.9/seg)[:,None]; ir=filt(ir,brillo); ir=filt(ir,180,'high'); ir/=np.sqrt((ir**2).sum(0)); ir=np.pad(ir,((int(pre*SR),0),(0,0))); M=s.n if not s.cola else s.n+len(ir); w=np.fft.irfft(np.fft.rfft(x,M,axis=0)*np.fft.rfft(ir,M,axis=0),M,axis=0)[:s.n]; s.bus[bus]=(x+mez*w).astype(np.float32)
    def eco(s,bus,t,g=.35,n=4,f=2800):
        x=s.bus[bus]; y=x.copy(); w=x
        for k in range(1,n+1): w=filt(np.roll(w,int(t*s.b*SR),0)[:,::-1],f)*g if not s.cola else filt(np.concatenate([np.zeros((int(t*s.b*SR),2)),w])[:s.n,::-1],f)*g; y=y+w
        s.bus[bus]=y.astype(np.float32)
    def bombeo(s,bus,g=.35,cada=1.): # la mezcla respira con el bombo
        t=np.arange(s.n)/SR/s.b%cada; s.bus[bus]*=(1-g*np.exp(-t/.16))[:,None].astype(np.float32)
    def guarda(s,nombre,niv,lufs=-18.):
        import pyloudnorm as pl
        y=sum(s.bus[k]*g for k,g in niv.items()); y=filt(y,28,'high'); y=y-y.mean(0); med=pl.Meter(SR); y=y*10**((lufs-med.integrated_loudness(y))/20)
        for _ in range(2): y=np.tanh(y*.95/.9)*.9 if np.abs(y).max()>.9 else y
        if s.cola: f=int(1.5*SR); y[-f:]*=np.linspace(1,0,f)[:,None]**1.5
        print(nombre,'%.1f s  %.1f LUFS  pico %.2f  salto en la unión %.4f'%(len(y)/SR,med.integrated_loudness(y),np.abs(y).max(),np.abs(y[0]-y[-1]).max())); sf.write(f'{out}/{nombre}.wav',y.astype(np.float32),SR)
# ───── instrumentos ─────
def ar(n,a,r): t=np.arange(n)/SR; e=np.minimum(1,t/a); k=min(n,int(r*SR)); e[-k:]*=np.linspace(1,0,k)**1.6; return e
def sierra(f,d,fc,det=(0,),q=4,fases=None): # sierra aditiva con filtro que se mueve: fc(t)→Hz
    n=int(d*SR); t=np.arange(n)/SR; c=fc(t) if callable(fc) else np.full(n,fc); y=np.zeros(n); R=np.random.default_rng(int(f*97)); H=int(min(9000/f,40))
    paso=64; tt=np.arange(0,n+paso,paso)/SR; cc=np.interp(tt,t,c)
    for dt in det:
        g=f*2**(dt/1200); z=np.exp(2j*np.pi*(g*t+R.random())).astype(np.complex64); w=np.ones(n,np.complex64)
        for k in range(1,H+1):
            w=w*z; a=1/k/np.sqrt(1+(k*g/cc)**q)
            if a.max()<2e-3: break
            c=np.exp(1.7j*k*(len(det)>1)*R.random()); y+=np.interp(t,tt,a)*(w.imag*c.real+w.real*c.imag)
    return y/len(det)**.6
def colchon(f,d,fc=1400,vel=1.,a=.9,r=1.4): L=[sierra(f,d+r,lambda t:fc*(.55+.45*np.sin(np.pi*np.minimum(1,t/(d+r)))),det) for det in((-9,4,13),(-13,-3,8))]; e=ar(len(L[0]),a,r); return np.stack(L,1)*e[:,None]*vel*.3
def bajo(f,d,fc=520,ata=.004): n=int((d+.08)*SR); t=np.arange(n)/SR; y=sierra(f,d+.08,lambda t:fc*(.35+1.4*np.exp(-t/.11)),(-4,4))+.8*np.sin(2*np.pi*f*t); return np.tanh(1.3*y)*ar(n,ata,.08)*.5
def sub(f,d): n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+.18*np.sin(4*np.pi*f*t))*ar(n,.02,.12)*.7
def pianoe(f,d,v=.7): # piano eléctrico por FM, con golpe de diapasón
    n=int((d+.7)*SR); t=np.arange(n)/SR; I=2.5*v*np.exp(-t/.45)+.45; y=np.sin(2*np.pi*f*t+I*np.sin(2*np.pi*f*t))*np.exp(-t/(1.6*(220/f)**.35))+.16*v*np.sin(2*np.pi*f*14.02*t)*np.exp(-t/.05)+.25*np.sin(2*np.pi*2*f*t)*np.exp(-t/.6); w=.5+.5*np.sin(2*np.pi*4.3*t); y=y*ar(n,.002,.6)*v; return np.stack([y*(.78+.22*w),y*(1-.22*w)],1)*.5
def cuerda(f,d,v=.7,pos=.18,caida=.9965,mudo=False): # guitarra criolla: cuerda pulsada (Karplus-Strong afinada) y caja
    n=int((d+1.2)*SR); P=SR/f; k=int(P-.5); fr=P-.5-k; R=np.random.default_rng(int(f*31+v*100)); ex=np.zeros(n); b=R.uniform(-1,1,k); b=filt(b,900+4200*v); b-=b.mean(); q=max(1,int(pos*k)); b=b-np.roll(b,q)*.8; ex[:k]=b; g=(.985 if mudo else caida)**(220/f)**.35
    A=np.zeros(k+3); A[0]=1; c0,c1=.5*(1-fr),.5; A[k]-=g*c0; A[k+1]-=g*(c1); A[k+2]-=g*.5*fr; y=lfilter([1.],A,ex)
    for ff,bw,a in((104,26,.9),(207,40,.8),(410,90,.5)): r=np.exp(-np.pi*bw/SR); q=2*np.pi*ff/SR; y=y+a*lfilter([(1-r)*2*np.sin(q)],[1,-2*r*np.cos(q),r*r],y) # caja: ganancia pareja en cada resonancia
    return y*ar(n,.0006,.9 if not mudo else .3)*v*1.1
def bandoneon(f,d,v=.7,vib=0.): # dos lengüetas en octava con fuelle: pulsos angostos por la caja del instrumento
    n=int((d+.14)*SR); t=np.arange(n)/SR; R=np.random.default_rng(int(f*7)); vi=vib*np.sin(2*np.pi*5.2*t)*np.minimum(1,t/.5); fue=(np.minimum(1,t/.055)**.8)*(1+.05*np.sin(2*np.pi*2.3*t+R.random()*6)); y=0
    for mul,dt,am in((1,0,1.),(2,2.5,.62),(1,-1.5,.35)):
        ph=2*np.pi*np.cumsum(f*mul*2**((dt+vi*14)/1200))/SR
        for k in range(1,int(min(8200/(f*mul),30))+1): fk=k*f*mul; am2=am*(1/k**.72)*(1+.9*np.exp(-((fk-1050)/420)**2)+.7*np.exp(-((fk-2700)/700)**2))/(1+(fk/3900)**4); y=y+am2*np.sin(k*ph+k*k*.9)*(1 if k<5 else np.minimum(1,t/(.03+.006*k)))
    y=y+filt(R.standard_normal(n),(1800,5200),'band')*.05; return y*fue*ar(n,.01,.13)*v*.17
def campana(f,d,v=.5): n=int((d+1.8)*SR); t=np.arange(n)/SR; return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t/dd) for r,a,dd in((1,1,1.1),(2.0,.35,.7),(3.01,.22,.4),(5.4,.09,.16)))*ar(n,.002,.9)*v*.4
def pulsada(f,d,fc=2200,v=.6): n=int((d+.25)*SR); return sierra(f,d+.25,lambda t:fc*(.18+np.exp(-t/.09)),(-6,6))*ar(n,.002,.25)*v*.45*np.exp(-np.arange(n)/SR/.35)
def bronce(f,d,v=.8): # sección de metales: el brillo sube con el ataque
    L=[sierra(f,d+.25,lambda t:700+3600*v*np.minimum(1,t/.07)*(.55+.45*np.exp(-t/.5)),det,5) for det in((-6,3,9),(-10,-2,6))]; return np.stack(L,1)*ar(len(L[0]),.028,.25)[:,None]*v*.36
def bombo(v=1.,d=.42,f0=47): t=np.arange(int(d*SR))/SR; ph=2*np.pi*np.cumsum(f0+115*np.exp(-t/.028)+30*np.exp(-t/.09))/SR; return (np.tanh(1.8*np.sin(ph))*np.exp(-t/.17)+.18*np.random.default_rng(1).standard_normal(len(t))*np.exp(-t/.004))*v*ar(len(t),.0008,.06)
def caja(v=1.,tono=186,d=.24): t=np.arange(int(d*SR))/SR; R=np.random.default_rng(int(v*50)); return (.55*np.sin(2*np.pi*tono*t)*np.exp(-t/.05)+.32*np.sin(2*np.pi*tono*1.6*t)*np.exp(-t/.03)+.75*filt(R.standard_normal(len(t)),(1100,9000),'band')*np.exp(-t/.075))*v*ar(len(t),.0006,.05)
def aro(v=.5): t=np.arange(int(.08*SR))/SR; return (np.sin(2*np.pi*1680*t)*.6+np.sin(2*np.pi*510*t))*np.exp(-t/.014)*v
def plato(v=.4,ab=False): d=.32 if ab else .07; t=np.arange(int(d*SR))/SR; R=np.random.default_rng(int(v*991)); return filt(R.standard_normal(len(t)),6800,'high',3)*np.exp(-t/(.12 if ab else .018))*v*.6
def shaker(v=.3): t=np.arange(int(.11*SR))/SR; return filt(np.random.default_rng(int(v*771)).standard_normal(len(t)),(4200,11000),'band')*np.sin(np.pi*t/.11)**2*v*.7
def tom(f,v=.8): t=np.arange(int(.6*SR))/SR; return np.sin(2*np.pi*np.cumsum(f*(1+.6*np.exp(-t/.04)))/SR)*np.exp(-t/.19)*v+.12*np.random.default_rng(3).standard_normal(len(t))*np.exp(-t/.01)*v
def subida(seg,v=.5): n=int(seg*SR); t=np.linspace(0,1,n); x=np.random.default_rng(8).standard_normal((n,2)); a=filt(x,(500,2500),'band'); b=filt(x,(2500,9500),'band'); return ((a*(1-t[:,None])+b*t[:,None])*t[:,None]**2.4)*v
def golpe(v=1.): n=int(3*SR); t=np.arange(n)/SR; x=np.random.default_rng(5).standard_normal((n,2)); return (np.sin(2*np.pi*np.cumsum(38+50*np.exp(-t/.1))/SR)*np.exp(-t/.8))[:,None]*v+filt(x,900)*np.exp(-t/.5)[:,None]*v*.35
for _f in 'colchon bajo sub pianoe cuerda bandoneon campana pulsada bronce bombo caja aro plato shaker tom'.split(): globals()[_f]=functools.lru_cache(maxsize=240)(globals()[_f])
AC={'dm':'d f a','dm9':'d f a c e','bbmaj7':'bb d f a','gm7':'g bb d f','gm9':'g bb d f a','am7':'a c e g','a7':'a c# e g','fmaj7':'f a c e','c':'c e g','cadd9':'c e g d','f':'f a c','bb':'bb d f','g7':'g b d f','em7b5':'e g bb d','ebmaj7':'eb g bb d','d':'d f# a','g':'g b d','a':'a c# e','bm':'b d f#','dmaj7':'d f# a c#','gmaj7':'g b d f#','em7':'e g b d','f#m7':'f# a c# e','asus':'a d e','dsus':'d g a'}
def ac(n,oct=3,inv=0): # acorde en posición cerrada, conducido cerca de la octava pedida
    r=[]; prev=12*(oct+1)-1
    for x in AC[n].split():
        k=N[x[0]]-x.count('b',1)+x.count('#'); k=k%12+12*(oct+1)
        while k<=prev: k+=12
        r.append(k); prev=k
    for _ in range(inv): r=r[1:]+[r[0]+12]
    return r
def raiz(n,o=2): x=AC[n].split()[0]; return (N[x[0]]-x.count('b',1)+x.count('#'))%12+12*(o+1)
MOTIVO=[(0,1.5,'d5'),(1.5,1.5,'a4'),(3,1,'g4'),(4,1.5,'f4'),(5.5,1.5,'e4'),(7,1,'f4'),(8,3.5,'d4')] # en tiempos
RESP=[(0,1.5,'f4'),(1.5,1.5,'g4'),(3,1,'a4'),(4,1.5,'bb4'),(5.5,1.5,'a4'),(7,1,'g4'),(8,1.5,'a4'),(9.5,2,'c#5')]
quiere=lambda n:not solo or n in solo

if quiere('titulo'): # menú: pulso cinematográfico y bandoneón con el motivo
    p=Pista(92,48,1); prog=['dm9','bbmaj7','gm7','a7']*2+['dm9','fmaj7','gm9','a7','bbmaj7','cadd9','dm9','a7']; prog=(prog*3)[:48]
    for c,x in enumerate(prog):
        T=c*4
        for k in ac(x,3): p.add('col',colchon(hz(k),4*p.b,900+500*np.sin(c/48*2*np.pi)**2),T,.5)
        if c>=4:
            for j,(t,d) in enumerate(((0,1.4),(1.5,1.4),(3,.9))): p.add('bajo',bajo(hz(raiz(x,1)+(12 if j==2 else 0)),d*p.b*.9,420),T+t,.75)
        if c%16>=4 or c>=16:
            for j in range(16): k=ac(x,4)[[0,2,1,3,2,1,0,2][j%8]%len(ac(x,4))]; p.add('arp',pulsada(hz(k),.18,900+1100*(c%16)/16,.32+.16*(j%4==0)),T+j*.25,.5,.55*np.sin(j*1.7+c))
        if c>=12 and not 28<=c<32:
            for t in(0,1.5,3): p.add('bat',bombo(.75 if t else .95),T+t)
            for j in range(8): p.add('perc',shaker(.16+.12*(j%2)),T+j*.5,.8,.35)
            if c>=20: p.add('bat',aro(.42),T+2.5); p.add('bat',caja(.42),T+1); p.add('bat',caja(.48),T+3)
        if c%8==7: p.add('perc',subida(2*p.b,.22),T+2)
        if c in(12,20,32): p.add('bat',golpe(.55),T)
    for ini,frase,o in((4,MOTIVO,0),(8,RESP,0),(12,MOTIVO,0),(16,RESP,0),(20,MOTIVO,0),(24,RESP,0),(34,MOTIVO,0),(38,RESP,0),(42,MOTIVO,0)):
        for t,d,n in frase: p.add('ban',bandoneon(hz(m(n)),d*p.b*.93,.62+.12*(t==0),.6),ini*4+t,.95,-.08)
        if ini>=20:
            for t,d,n in frase: p.add('cue',colchon(hz(m(n)+12),d*p.b,2400,.7,.12,.3),ini*4+t,.22,.2)
    p.sala('col',3,.35); p.eco('arp',.75,.4); p.sala('arp',2.2,.3); p.sala('ban',2.6,.34); p.sala('cue',3,.5); p.sala('perc',1.2,.2); p.sala('bat',.8,.1,6000); p.bombeo('col',.22); p.guarda('titulo',dict(col=.55,bajo=.62,arp=.5,ban=.85,cue=.7,bat=.62,perc=.5),-17)

if quiere('fabrica1'): # oficina de mañana: piano eléctrico, contrabajo sintético y escobillas
    p=Pista(82,40,2); prog=['fmaj7','em7','dm9','cadd9','bbmaj7','am7','gm9','a7']; R=p.R
    for c in range(40):
        x=prog[c%8]; T=c*4; a=ac(x,3,1)
        for t,v in((0,.55),(1.75,.36),(2.5,.42)) if c%2==0 else ((0,.5),(2.25,.4)): 
            for j,k in enumerate(a): p.add('pe',pianoe(hz(k),1.1*p.b,v*(.92+.1*R.random())),T+t+.012*j,.5)
        p.add('sub',sub(hz(raiz(x,1)),1.6*p.b),T,.8); p.add('sub',sub(hz(raiz(x,1)+(7 if c%2 else 12)),.9*p.b),T+2.5,.55)
        for k in a[:3]: p.add('col',colchon(hz(k+12),4*p.b,1500,.8),T,.3)
        if c>=8 and not 24<=c<28:
            p.add('bat',bombo(.55,.35),T); p.add('bat',bombo(.4,.35),T+2.5); p.add('bat',aro(.26),T+1); p.add('bat',aro(.3),T+3)
            for j in range(8): p.add('perc',plato(.13+.07*(j%2)),T+j*.5+(.06 if j%2 else 0),.7,-.3)
        if 12<=c<24 or c>=30:
            esc=[m(z) for z in 'c5 d5 e5 g5 a5 c6'.split()]; 
            if c%2==0: i=int(R.integers(0,4)); 
            for t,st in(((.5,0),(1.25,1),(2,2)) if c%2==0 else ((.5,1),(2,-1))): p.add('mel',campana(hz(esc[max(0,min(5,i+st))]),.8*p.b,.5),T+t,.6,.25)
    p.sala('pe',1.8,.22); p.eco('mel',.75,.42,5); p.sala('mel',3,.5); p.sala('col',3,.4); p.sala('bat',.7,.12); p.guarda('fabrica1',dict(pe=.8,sub=.26,col=.62,bat=.62,perc=.95,mel=.7),-19)

if quiere('fabrica2'): # mate en el muelle de carga: guitarra criolla en milonga lenta y un bandoneón que asoma
    p=Pista(76,36,3); prog=['dm','gm7','a7','dm','bbmaj7','fmaj7','em7b5','a7','dm','c','bbmaj7','a7']; R=p.R
    for c in range(36):
        x=prog[c%12]; T=c*4; a=ac(x,3); r=raiz(x,2); L=[(0,r),(.5,a[1]),(1,a[2]),(1.5,r+(7 if x!='em7b5' else 6)),(2,a[2]+0),(2.5,a[1]),(3,r+12),(3.5,a[1])] # 3-3-2
        for j,(t,k) in enumerate(L): p.add('gui',cuerda(hz(k),.9*p.b if j%3 else 1.6*p.b,.62 if t in(0,1.5,3) else .4),T+t+R.normal(0,.008),.8,-.18+.05*j)
        if c>=4: p.add('sub',sub(hz(raiz(x,1)),1.3*p.b),T,.6); p.add('sub',sub(hz(raiz(x,1)),.9*p.b),T+1.5,.4); p.add('sub',sub(hz(raiz(x,1)+12),.7*p.b),T+3,.38)
        for k in a[:3]: p.add('col',colchon(hz(k+12),4*p.b,760,.6,1.2),T,.2)
        if c>=12: 
            for j in range(8): p.add('perc',shaker(.1+.08*(j in(0,3,6))),T+j*.5,.8,.3)
            p.add('perc',tom(88,.28),T); p.add('perc',tom(104,.2),T+1.5); p.add('perc',tom(88,.22),T+3)
    for ini,fr in((12,MOTIVO),(16,RESP),(24,[(t,d,n) for t,d,n in MOTIVO]),(28,RESP)):
        for t,d,n in fr: p.add('ban',bandoneon(hz(m(n)-(12 if ini<20 else 0)),d*p.b*.95,.5,.7),ini*4+t+R.normal(0,.012),.8,.15)
    for c,L in((8,'a4 bb4 a4 f4'),(20,'d5 c5 a4 g4'),(32,'f4 e4 d4 a3')):
        for j,n in enumerate(L.split()): p.add('gui2',cuerda(hz(m(n)),2*p.b,.66),c*4+j*1.5+(j>1)*.5,.8,.3)
    p.sala('gui',1.6,.2,5200); p.sala('gui2',2.2,.35,5200); p.sala('ban',2.6,.38); p.sala('col',3,.4); p.sala('perc',1.2,.2); p.guarda('fabrica2',dict(gui=.8,gui2=.62,sub=.38,col=.42,perc=.4,ban=.5),-19)

if quiere('fabrica3'): # turno noche en el túnel de viento: arpegios lentos y mucho aire
    p=Pista(100,48,4); prog=['bbmaj7','bbmaj7','fmaj7','fmaj7','gm9','gm9','dm9','cadd9']; R=p.R
    for c in range(48):
        x=prog[c%8]; T=c*4; a=ac(x,4); 
        if c%2==0: 
            for k in ac(x,3): p.add('col',colchon(hz(k),8*p.b,1500+700*np.sin(c/48*2*np.pi),.9,2.2,2.2),T,.42)
            p.add('sub',sub(hz(raiz(x,1)),7.4*p.b),T,.6)
        for j in range(8): 
            if (j*5+c*3)%8<(4 if c<16 else 6): p.add('arp',pulsada(hz(a[(j*3+c)%len(a)]+12*((j+c)%5==0)),.2,2300+1300*np.sin(c*.4),.3+.1*(j%4==0)),T+j*.5,.5,.6*np.sin(j*2.2+c))
        if c>=8 and c%8<7: p.add('bat',bombo(.42,.34),T); p.add('bat',bombo(.32,.34),T+2); p.add('bat',plato(.1),T+1); p.add('bat',plato(.12),T+3); 
        if c>=16 and c%4==0: 
            L=['a5','g5','f5','c5'] if c%8==0 else ['d5','f5','g5','a5']
            for j,n in enumerate(L): p.add('mel',campana(hz(m(n)),2*p.b,.42),T+j*3+(j==3)*0,.6,.3*(-1)**j)
    p.eco('arp',.75,.46,6); p.sala('arp',3,.4); p.eco('mel',1.5,.4,4); p.sala('mel',4,.6); p.sala('col',4,.5); p.bombeo('col',.18,2); p.guarda('fabrica3',dict(col=.66,sub=.24,arp=1.,bat=.6,mel=.95),-19)

if quiere('previa'): # viernes a domingo: el paddock se despierta
    p=Pista(112,48,5); prog=['dm','dm','bb','c','gm7','gm7','a7','a7']; R=p.R
    for c in range(48):
        x=prog[c%8]; T=c*4; r=raiz(x,1); s=c//8
        for j in range(16): 
            if j%8 in(0,3,6) or s>=2: p.add('bajo',bajo(hz(r+(12 if j%8==6 else 0)),.2*p.b if j%8 not in(0,3,6) else .42*p.b,300+90*s+(260 if j%8==0 else 0)),T+j*.25,.62 if j%8 in(0,3,6) else .34)
        for k in ac(x,3): p.add('col',colchon(hz(k),4*p.b,800+260*s,.8,.5,.8),T,.34)
        if s>=1: 
            for t in range(4): p.add('bat',bombo(.85),T+t)
            for j in range(8): p.add('perc',plato(.16+.14*(j%2),j%2==1 and s>=3),T+j*.5,.7,.25)
        if s>=2: p.add('bat',caja(.6),T+1); p.add('bat',caja(.64),T+3)
        if s>=2 and s!=4:
            for t in(0,1.5,3): 
                for k in ac(x,4): p.add('sta',pulsada(hz(k),.22,2600,.62),T+t,.42,.3*np.sin(k))
        if c%8==7: p.add('perc',subida(4*p.b,.34),T); [p.add('bat',tom(f,.55),T+3+i*.25) for i,f in enumerate((150,130,110,92))]
        if c%16==0 and c: p.add('bat',golpe(.6),T)
    for ini,fr in((16,MOTIVO),(20,RESP),(24,MOTIVO),(28,RESP),(40,MOTIVO)):
        for t,d,n in fr: p.add('cue',colchon(hz(m(n)),d*p.b,2600,.9,.06,.25),ini*4+t,.55); p.add('cue',colchon(hz(m(n)+12),d*p.b,2900,.7,.06,.25),ini*4+t,.3)
    for t,d,n in MOTIVO: p.add('ban',bandoneon(hz(m(n)),d*p.b*.9,.6,.4),32*4+t,.9); p.add('ban',bandoneon(hz(m(n)),d*p.b*.9,.6,.4),36*4+t,.9)
    p.sala('col',2.2,.3); p.sala('sta',1.6,.25); p.eco('sta',.75,.3,3); p.sala('cue',2.4,.35); p.sala('ban',2.2,.3); p.sala('bat',.7,.1,6500); p.sala('perc',1,.15); p.bombeo('col',.4); p.bombeo('bajo',.25); p.guarda('previa',dict(col=.5,bajo=.62,sta=.5,cue=.62,ban=.8,bat=.72,perc=.5),-17)

if quiere('tension'): # grilla de largada: reloj, corazón y cuerdas que no resuelven
    p=Pista(120,48,6); prog=['dm','dm','ebmaj7','ebmaj7','dm','dm','bb','a7']
    for c in range(48):
        x=prog[c%8]; T=c*4; r=raiz(x,1)
        for t in(0,.75): p.add('bat',bombo(.8 if t==0 else .5,.5,42),T+t); p.add('bat',bombo(.7 if t==0 else .42,.5,42),T+2+t)
        for j in range(16): p.add('ost',cuerda(hz(ac(x,3)[0]+(12 if j%4==3 else 0)),.12,.42+.2*(j%4==0),.12,mudo=True),T+j*.25,.6,.35*(-1)**j); 
        for j in range(4): p.add('perc',aro(.18+.1*(j%2)),T+j,.6,-.4)
        for k in ac(x,3): p.add('col',colchon(hz(k),4*p.b,520+900*(c%16)/16,.9,.8,.8),T,.42)
        p.add('sub',sub(hz(r),3.8*p.b),T,.6)
        if c%8 in(2,3,6,7): p.add('cue',colchon(hz(m('a5') if c%8<4 else m('bb5') if c%8==6 else m('a5')),4*p.b,2300,.6,1.4,.8),T,.26)
        if c%8==7: p.add('perc',subida(4*p.b,.3),T)
        if c%16==0: p.add('bat',golpe(.5),T)
    p.sala('ost',1.4,.25); p.sala('cue',3,.5); p.sala('col',2.6,.35); p.sala('bat',1.2,.12,3000); p.sala('perc',1.6,.4); p.guarda('tension',dict(bat=.66,ost=.95,perc=.6,col=.7,sub=.26,cue=.7),-18)

if quiere('podio'): # el motivo en mayor, con metales; termina, no gira
    p=Pista(118,26,7,cola=4.5); prog=['d','a','bm','g','d','a','g','asus']*3+['d','d']; MAY=[(0,1.5,'d5'),(1.5,1.5,'a4'),(3,1,'g4'),(4,1.5,'f#4'),(5.5,1.5,'e4'),(7,1,'f#4'),(8,3.5,'d4')]; RM=[(0,1.5,'f#4'),(1.5,1.5,'g4'),(3,1,'a4'),(4,1.5,'b4'),(5.5,1.5,'a4'),(7,1,'g4'),(8,3.6,'a4')]
    for c,x in enumerate(prog[:26]):
        T=c*4; fin=c>=24; r=raiz(x,1)
        for k in ac(x,3): p.add('col',colchon(hz(k),(8 if c==24 else 4)*p.b,2100,.9,.15,1.),T,.4 if c!=25 else 0)
        if not fin:
            for t in(0,1.5,3): p.add('bajo',bajo(hz(r),(1.3 if t<3 else .9)*p.b,520),T+t,.7); [p.add('met',bronce(hz(k),.36*p.b,.62),T+t,.3) for k in ac(x,3)]
            for t in(0,1.5,2.5): p.add('bat',bombo(.95),T+t)
            p.add('bat',caja(.8),T+1); p.add('bat',caja(.85),T+3); [p.add('perc',plato(.24,j%2==1),T+j*.5,.7,.25) for j in range(8)]
        elif c==24: p.add('bat',golpe(1.),T); p.add('bajo',bajo(hz(r),6*p.b,420),T,.8); [p.add('met',bronce(hz(k),6*p.b,.9),T,.42) for k in ac(x,3)+[m('d5')]]
        if c%8==7: [p.add('bat',tom(f,.8),T+2+i*.25) for i,f in enumerate((170,170,150,150,125,125,100,100))]; p.add('perc',subida(4*p.b,.4),T)
        if c%8==0: p.add('bat',golpe(.7),T)
    for ini,fr in((0,MAY),(4,RM),(8,MAY),(12,RM),(16,MAY),(20,RM)):
        for t,d,n in fr: 
            p.add('met',bronce(hz(m(n)),d*p.b*.92,.95),ini*4+t,.75)
            if ini>=8: p.add('met',bronce(hz(m(n)+12),d*p.b*.92,.7),ini*4+t,.36); p.add('ban',bandoneon(hz(m(n)),d*p.b*.9,.6),ini*4+t,.6)
    p.sala('met',2.2,.28,5200); p.sala('col',2.4,.3); p.sala('bat',1,.14,6500); p.sala('perc',1,.15); p.sala('ban',2,.3); p.guarda('podio',dict(met=.72,col=.5,bajo=.6,bat=.75,perc=.5,ban=.5),-15)

if quiere('derrota'): # el garaje se desarma: bandoneón solo y cuerdas
    p=Pista(62,16,8,cola=5); prog=['dm','bbmaj7','gm7','a7','dm','fmaj7','em7b5','a7','bbmaj7','fmaj7','gm9','a7','dm','gm7','dm','dm']; R=p.R
    for c,x in enumerate(prog):
        T=c*4
        for k in ac(x,3): p.add('col',colchon(hz(k),4*p.b,640,.9,1.4,1.8),T,.42)
        p.add('sub',sub(hz(raiz(x,1)),3.7*p.b),T,.5)
        for j,k in enumerate(ac(x,3,1)[:4]): p.add('gui',cuerda(hz(k),2.4*p.b,.4),T+j*.5+R.normal(0,.01),.7,-.2+.1*j)
    for ini,fr in((2,MOTIVO),(6,RESP),(10,[(t,d,n) for t,d,n in MOTIVO])):
        for t,d,n in fr: p.add('ban',bandoneon(hz(m(n)),d*p.b*.98,.6,.8),ini*4+t+R.normal(0,.015),.9)
    p.sala('ban',3,.42); p.sala('col',3.6,.45); p.sala('gui',2.4,.35,5200); p.guarda('derrota',dict(col=.6,sub=.45,gui=.55,ban=.8),-19)
