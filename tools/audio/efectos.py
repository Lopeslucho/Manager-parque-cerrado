#!/usr/bin/env python3
"""Efectos y ambientes del juego, por síntesis propia (modos de objetos golpeados, ruido filtrado, voces de formantes).
   Uso: efectos.py <carpeta de salida>   → wav por efecto; después empacar.py los comprime y arma el índice."""
import sys, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample
SR=48000; out=sys.argv[1]; solo=sys.argv[2] if len(sys.argv)>2 else ''; os.makedirs(out,exist_ok=True); R=np.random.default_rng(2026)
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo/(SR/2),min(hi,SR*.49)/(SR/2)],'band',output='sos'),x,axis=0)
def lp(x,f,o=2): return sosfilt(butter(o,f/(SR/2),'low',output='sos'),x,axis=0)
def hp(x,f,o=2): return sosfilt(butter(o,f/(SR/2),'high',output='sos'),x,axis=0)
def T(s): return np.arange(int(SR*s))/SR
def ruido(s,ch=1): x=R.standard_normal((int(SR*s),ch)); return x[:,0] if ch==1 else x
def env(t,a,d): return np.minimum(1,t/max(a,1e-5))*np.exp(-np.maximum(0,t-a)/d)
def modos(s,fs,ds,gs,golpe=.0008): # objeto golpeado: cada modo con su caída
    t=T(s); y=sum(g*np.sin(2*np.pi*f*t+R.random()*.6)*np.exp(-t/d) for f,d,g in zip(fs,ds,gs)); return y*np.minimum(1,t/golpe)*np.minimum(1,(s-t)/(s*.25))
def mas(*xs): # suma señales de distinto largo
    y=np.zeros(max(map(len,xs))); 
    for x in xs: y[:len(x)]+=x
    return y
def pon(y,x,t,g=1.):
    i=int(t*SR); n=min(len(y)-i,len(x)); 
    if n>0: y[i:i+n]+=g*x[:n]
    return y
def sala(x,s=.35,mez=.18,brillo=6000): # cuarto chico, para que no suene pegado al parlante
    n=int(SR*s); ir=R.standard_normal((n,2))*np.exp(-np.arange(n)/SR/(s/5))[:,None]; ir=lp(ir,brillo); ir/=np.sqrt((ir**2).sum(0)); x2=x if x.ndim==2 else np.stack([x,x],1); x2=np.pad(x2,((0,n),(0,0))); w=np.stack([fftconvolve(x2[:,k],ir[:,k])[:len(x2)] for k in(0,1)],1); return x2+mez*w
def guarda(n,x,pico=.8,ini=.0005,fin=.01,mono=False):
    if solo and not n.startswith(solo): return
    x=np.asarray(x,float); x=x-x.mean(0) if len(x)>SR*.5 else x; a=int(ini*SR); b=int(fin*SR); w=np.ones(len(x)); w[:a]=np.linspace(0,1,a); w[-b:]=np.linspace(1,0,b); x=x*(w if x.ndim==1 else w[:,None]); x=x/np.abs(x).max()*pico
    # recorta la cola muda
    e=np.abs(x if x.ndim==1 else x.max(1)); k=np.where(e>pico*.0015)[0]; x=x[:min(len(x),k[-1]+int(.01*SR))]
    if mono and x.ndim==2: x=x.mean(1)
    sf.write(f'{out}/{n}.wav',x.astype(np.float32),SR)
def lazo(n,f,seg,cruce=2.5,nivel=-23): # bucle exacto por fundido de igual potencia
    if solo and not n.startswith(solo): return
    x=f(seg+cruce); c=int(cruce*SR); L=int(seg*SR); a=np.sin(np.linspace(0,np.pi/2,c))[:,None]; b=np.cos(np.linspace(0,np.pi/2,c))[:,None]; y=x[:L].copy(); y[:c]=x[:c]*a+x[L:L+c]*b; y=y/np.sqrt((y**2).mean())*10**(nivel/20); pk=np.abs(y).max(); y=y*min(1,.9/pk); sf.write(f'{out}/{n}.wav',y.astype(np.float32),SR)
# ───── interfaz: plástico, metal, papel ─────
def click(f=2100,d=.006,g=1,cuerpo=420): t=T(.09); return g*(bp(ruido(.09),f*.6,f*1.7)*np.exp(-t/d)*.9+modos(.09,[cuerpo,cuerpo*2.76,f*1.31],[.012,.007,.004],[.5,.22,.3]))
def ui():
    guarda('ui.toque',sala(click(1900,.0035,1,360),.12,.05),.5,mono=True)
    y=np.zeros(int(SR*.14)); pon(y,click(2600,.003,.7,520),0); pon(y,click(1700,.005,1,300),.028); guarda('ui.solapa',sala(y,.14,.06),.5,mono=True)
    y=np.zeros(int(SR*.16)); pon(y,click(3200,.002,.6,700),0); pon(y,mas(modos(.12,[240,655,1480,3120],[.02,.014,.01,.006],[1,.6,.4,.3]),.4*click(2400,.004)),.034); guarda('ui.llave',sala(y,.15,.07),.6,mono=True)
    # confirmar: tecla con peso y un eco afinado muy corto
    y=np.zeros(int(SR*.5)); pon(y,click(1500,.007,1,210),0); pon(y,modos(.45,[523.25,784,1046.5,1570],[.12,.09,.06,.03],[.30,.22,.1,.05],.006),.03); guarda('ui.confirma',sala(y,.5,.14),.6)
    # plata: sellos y billetes contados
    y=np.zeros(int(SR*.6)); 
    for i in range(5): pon(y,bp(ruido(.05),2600,9000)*env(T(.05),.004,.011),.05*i+R.random()*.012,.5+.1*i)
    pon(y,modos(.3,[1870,2954,4310,6230],[.07,.05,.04,.02],[.4,.3,.2,.12]),.29,.5); pon(y,click(900,.012,1,150),.285); guarda('ui.plata',sala(y,.3,.1),.6)
    # aviso: dos notas de madera (marimba apagada)
    y=np.zeros(int(SR*.8)); mar=lambda f:modos(.55,[f,f*3.93,f*9.2],[.17,.045,.012],[1,.22,.1],.0015); pon(y,mar(587.33),0,.8); pon(y,mar(880),.105,.7); guarda('ui.aviso',sala(y,.6,.16),.55)
    y=np.zeros(int(SR*.8)); pon(y,mar(440),0); pon(y,mar(440),.13); pon(y,mar(349.2),.26); guarda('ui.alerta',sala(y,.5,.14),.6)
    y=np.zeros(int(SR*.5)); 
    for k in(0,.09): pon(y,mas(modos(.3,[172,259,431],[.06,.045,.02],[1,.5,.25],.002),.3*click(700,.01,1,130)),k,1-k*3)
    guarda('ui.error',sala(y,.3,.1),.6)
    t=T(.42); y=bp(ruido(.42),1500,11000)*(np.interp(t,[0,.03,.1,.16,.24,.42],[0,1,.35,.7,.2,0]))*(.6+.4*lp(np.abs(ruido(.42)),45)*3); guarda('ui.papel',sala(y,.25,.08),.4)
    # firma: pluma sobre papel, tres trazos, y sello de goma
    y=np.zeros(int(SR*1.15)); 
    for a,b,g in((0,.2,.7),(.24,.13,.6),(.4,.26,.9)): tt=T(b); pon(y,bp(ruido(b),2200,7500)*np.sin(np.pi*tt/b)**.6*(.55+.45*np.sin(2*np.pi*(17+9*R.random())*tt)),a,g*.35)
    pon(y,modos(.3,[88,143,320],[.07,.05,.025],[1,.7,.35],.002)+.35*lp(ruido(.3),1500)*np.exp(-T(.3)/.02),.78,1.); guarda('ui.firma',sala(y,.35,.12),.75)
    guarda('ui.precinto',click(3800,.0025,1,980),.4,mono=True)
    y=np.zeros(int(SR*.7)); pon(y,click(2900,.004,.7,800),0); pon(y,modos(.6,[96,204,415,1130,2470],[.09,.07,.05,.04,.02],[1,.8,.4,.25,.18],.001)+.5*bp(ruido(.6),300,3000)*np.exp(-T(.6)/.012),.05); guarda('ui.traba',sala(y,.45,.16),.85)
    y=np.zeros(int(SR*.4)); pon(y,modos(.3,[610,1490,2820],[.03,.02,.012],[.7,.5,.3]),.0); pon(y,click(2100,.006,.8,420),.055); guarda('ui.suelta',sala(y,.3,.1),.55)
    # avance de día: hoja de calendario
    y=np.zeros(int(SR*.4)); t=T(.2); pon(y,bp(ruido(.2),900,7000)*np.interp(t,[0,.05,.12,.2],[0,.5,1,0])**1.5,0,.8); pon(y,click(800,.012,1,170),.13); guarda('ui.dia',sala(y,.25,.1),.55)
# ───── carrera ─────
def pistola(k): # aire comprimido y engranajes: 0,45 s, el tono sube cuando la tuerca se suelta
    d=.42+.05*k; t=T(d+.15); on=np.interp(t,[0,.012,d-.03,d,d+.15],[0,1,1,.15,0]); rpm=np.interp(t,[0,.05,.16,d],[120,210,165+10*k,330+15*k]); ph=2*np.pi*np.cumsum(rpm)/SR
    imp=np.maximum(0,np.sin(ph*.25))**10; y=.8*(np.sign(np.sin(ph))*.25+np.sin(ph*2)*.3+np.sin(ph*7.1+.6*np.sin(ph))*.33+np.sin(ph*13.3)*.2)*on*(.45+.85*imp); y=y+bp(ruido(d+.15),1800,12000)*on*(.32+.55*imp)+bp(ruido(d+.15),500,1800)*on*.2
    y=np.tanh(1.7*y); pon(y,modos(.14,[1310,2890,4720,7100],[.03,.02,.015,.01],[.7,.6,.4,.3]),d-.015,.9); return sala(hp(y,180),.4,.13)
def carrera():
    for k in range(3): guarda(f'pistola#{k+1}',pistola(k),.75)
    y=np.zeros(int(SR*.7)); t=T(.3); pon(y,modos(.5,[182,410,935,2140,3350],[.09,.08,.05,.03,.02],[1,.8,.5,.4,.3])+.4*lp(ruido(.5),2500)*np.exp(-T(.5)/.015),0); pon(y,bp(ruido(.3),2500,11000)*np.interp(t,[0,.03,.3],[0,1,0])**2,.05,.35); pon(y,modos(.3,[240,620,1420],[.05,.04,.02],[1,.6,.4]),.21,.6); guarda('gato',sala(y,.4,.15),.8)
    # el auto cae: golpe sordo, carbono, y la goma que muerde
    y=np.zeros(int(SR*1.3)); pon(y,modos(.6,[52,88,146,330,710],[.12,.09,.06,.035,.02],[1.2,1,.6,.35,.2],.002)+.5*lp(ruido(.6),900)*np.exp(-T(.6)/.03),0); t=T(.9); f=np.interp(t,[0,.2,.9],[820,1010,700]); ph=2*np.pi*np.cumsum(f*(1+.03*lp(ruido(.9),30)*8))/SR; chi=(np.sin(ph)+.5*np.sin(2.02*ph)+.3*np.sin(3.05*ph))*.25+bp(ruido(.9),600,3500)*.4; pon(y,chi*np.interp(t,[0,.05,.35,.9],[0,1,.7,0]),.09,.35); guarda('baja',sala(y,.5,.15),.9)
    t=T(.5); y=modos(.5,[880,1760,2640],[.09,.04,.02],[1,.18,.06],.003); guarda('luz',sala(y,.5,.15),.6)
    t=T(2.2); y=np.sin(2*np.pi*np.cumsum(np.interp(t,[0,.25,2.2],[92,44,30]))/SR)*env(t,.004,.55)+.35*lp(ruido(2.2),260)*env(t,.01,.7); y=y*np.minimum(1,(2.2-t)/.6); guarda('largada',sala(np.tanh(1.6*y),1.2,.2,2500),.9)
    # alarma de dirección de carrera: dos tonos de tablero, redondeados
    y=np.zeros(int(SR*1.4)); 
    for i,f in enumerate((659.3,880,659.3,880)): tt=T(.19); pon(y,(np.sin(2*np.pi*f*tt)+.25*np.sin(4*np.pi*f*tt)+.1*np.sin(6*np.pi*f*tt))*np.interp(tt,[0,.008,.16,.19],[0,1,.8,0]),i*.2,.8)
    guarda('alarma',sala(y,.7,.16),.6)
    for k in range(2): # choque: impacto, carbono que se quiebra, pedazos, tierra
        y=np.zeros(int(SR*3.2)); pon(y,modos(.9,[41,67,113,190,342],[.18,.15,.1,.07,.05],[1.5,1.2,.9,.6,.4],.002)+1.1*lp(ruido(.9),1400)*np.exp(-T(.9)/.05),0,1.1); pon(y,bp(ruido(.5),900,9000)*np.exp(-T(.5)/.05),.004,.9)
        for _ in range(95): a=min(2.6,R.exponential(.32)+.02); f=R.uniform(900,6200); pon(y,modos(.16,[f,f*1.73,f*2.61],[.013,.009,.006],[1,.6,.4])+.6*bp(ruido(.16),1500,9000)*np.exp(-T(.16)/.006),a,R.uniform(.08,.55)*np.exp(-a/1.1))
        t=T(2.4); pon(y,bp(ruido(2.4),220,2600)*np.interp(t,[0,.15,1.1,2.4],[0,1,.45,0])*(.7+.5*lp(ruido(2.4),14)*11),.12,.33); guarda(f'choque#{k+1}',sala(np.tanh(1.4*y),1.3,.22,4200),.95)
    y=np.zeros(int(SR*.9)); pon(y,modos(.4,[78,163,390,880],[.06,.05,.04,.02],[1,.9,.6,.4])+.9*bp(ruido(.4),500,6500)*np.exp(-T(.4)/.022),0); 
    for _ in range(14): f=R.uniform(1200,5200); pon(y,modos(.1,[f,f*1.8],[.011,.007],[1,.5]),R.exponential(.09)+.01,R.uniform(.1,.35))
    guarda('toque',sala(y,.6,.16),.85)
    def goma(d,f0,f1,asp=.5): # fricción de goma: tono inestable con armónicos sobre ruido
        t=T(d); f=np.interp(t,[0,d*.3,d],[f0*.93,f0,f1])*(1+.10*lp(ruido(d),9)*20*.35+.02*lp(ruido(d),70)*8); ph=2*np.pi*np.cumsum(f)/SR; am=.55+.45*np.clip(1+lp(ruido(d),28)*9,0,2)/2; y=(np.sin(ph)+.6*np.sin(2*ph+.5)+.42*np.sin(3*ph)+.25*np.sin(4.02*ph)+.16*np.sin(5.01*ph))*am; return np.tanh(1.3*y)*.55+bp(ruido(d),f0*.8,f0*5)*asp
    d=1.7; t=T(d); guarda('chirrido',sala((goma(d,760,560)+.6*goma(d,1130,820,.2))*np.interp(t,[0,.07,1,d],[0,1,.7,0]),.9,.2),.8)
    d=.8; t=T(d); guarda('bloqueo',sala(goma(d,1050,870,.7)*np.interp(t,[0,.04,.5,d],[0,1,.7,0]),.6,.16),.75)
    for k in range(2):
        d=6.; t=T(d); y=lp(ruido(d,2),130+40*k,3)*9*np.interp(t,[0,.05+.5*k,1.2+k*.6,3,d],[0,1,.75,.35,0])[:,None]*(.6+.8*np.clip(lp(ruido(d,2),3.5)*28,-0.6,1.5)); 
        if k==0: y[:int(.5*SR)]+=(bp(ruido(.5,2),300,3500)*np.exp(-T(.5)/.09)[:,None])*.8
        guarda(f'trueno#{k+1}',np.tanh(y*1.2),.85,fin=.6)
# ───── gente: voces de formantes, de a cientos ─────
FORM={'a':(780,1250,2600),'e':(480,1900,2600),'o':(500,900,2500),'u':(340,760,2400)}
def voz(d,f0,voc,sube=0,br=.25): # un hincha: pulso glótico + soplo por tres formantes, con vibración y aspereza de grito
    t=T(d); g=f0*2**((sube*np.interp(t,[0,d*.25,d*.6,d],[-.3,1,.8,-.4])+.35*lp(ruido(d),6)*24*.15+.12*np.sin(2*np.pi*R.uniform(4.5,6.5)*t))/12); ph=np.cumsum(g)/SR; p=ph%1; s=(1-p)**2*(p>.02)-.33; s=s+br*ruido(d)*(.4+.6*(1-p)); y=0
    esc=R.uniform(.92,1.14)
    for f,b,a in zip(FORM[voc],(110,150,220),(1,.62,.3)): y=y+a*bp(s,max(80,f*esc-b),f*esc+b,1)
    return y*np.sin(np.pi*np.minimum(1,t/(.22*d+.02))/2)*np.interp(t,[0,d*.55,d],[1,.85,0])
def coro(d,n,vocs,entra,dur,f=(95,330),sube=2.5,br=.25):
    y=np.zeros((int(SR*d),2)); L=int(SR*d)
    for i in range(n):
        dd=R.uniform(*dur); x=voz(dd,np.exp(R.uniform(*np.log(f))),R.choice(vocs),R.uniform(.2,1)*sube,br); a=entra(i); pan=R.uniform(0,1); lej=R.uniform(.25,1); x=lp(x,1400+5200*lej)*lej; k=int(a*SR); m=min(L-k,len(x)); 
        if m>0: y[k:k+m,0]+=x[:m]*np.sqrt(1-pan); y[k:k+m,1]+=x[:m]*np.sqrt(pan)
    return y
def aplauso(d,n,perfil):
    y=np.zeros((int(SR*d),2)); G=[bp(ruido(.05),R.uniform(500,1100),R.uniform(2200,5200))*np.exp(-T(.05)/R.uniform(.004,.009)) for _ in range(24)]
    for i in range(n):
        t=R.uniform(0,.4); paso=R.uniform(.17,.3); g=G[R.integers(24)]; pan=R.uniform(0,1); a=R.uniform(.2,1)
        while t<d-.06: k=int(t*SR); q=a*perfil(t); y[k:k+len(g),0]+=g*q*np.sqrt(1-pan); y[k:k+len(g),1]+=g*q*np.sqrt(pan); t+=paso*R.uniform(.88,1.12)
    return y
def espacio(y,s=1.4,m=.5): return sala(y,s,m,3600)
def gente():
    if not solo or 'ovacion'.startswith(solo[:7]):
        for k in range(2):
            d=6.5; y=coro(d,190,['a','e','o','e'],lambda i:abs(R.normal(.15,.28))+(R.random()<.35)*R.uniform(.5,2.6),(1.2,3.4),sube=4); y=y/np.abs(y).max(); ap=aplauso(d,110,lambda t:np.interp(t,[0,.8,2,5,6.5],[0,.7,1,.6,0])); y=y+.35*ap/np.abs(ap).max(); t=T(d); y=y*np.interp(t,[0,.12,3.2,d],[0,1,.8,0])[:,None]; guarda(f'ovacion#{k+1}',espacio(y),.85,fin=.8)
    if not solo or 'susto'.startswith(solo[:5]):
        d=2.6; y=coro(d,130,['u','o','u'],lambda i:abs(R.normal(.05,.1)),(.7,1.7),sube=-2.5,br=.45); guarda('susto',espacio(y,1.2,.45),.8,fin=.4)
    def murmullo(d):
        y=np.zeros((int(SR*d),2)); 
        for _ in range(int(26*d)): # sílabas sueltas de mucha gente lejos
            dd=R.uniform(.12,.34); x=voz(dd,np.exp(R.uniform(*np.log((95,250)))),R.choice(['a','e','o','u','e','a']),R.uniform(-1,1.5),.3); lej=R.uniform(.12,.7)**1.4; x=lp(x,900+3300*lej)*lej; k=int(R.uniform(0,d-.4)*SR); pan=R.uniform(0,1); y[k:k+len(x),0]+=x*np.sqrt(1-pan); y[k:k+len(x),1]+=x*np.sqrt(pan)
        for _ in range(int(d/3.2)): x=voz(R.uniform(.5,1.3),R.uniform(140,330),R.choice(['e','a','o']),R.uniform(1,4),.2); x=lp(x,2600)*R.uniform(.5,1.1); k=int(R.uniform(0,d-1.4)*SR); pan=R.uniform(.1,.9); y[k:k+len(x),0]+=x*np.sqrt(1-pan); y[k:k+len(x),1]+=x*np.sqrt(pan)
        y=y/np.sqrt((y**2).mean()); b=bp(ruido(d,2),180,1500,1); b/=np.sqrt((b**2).mean()); z=espacio(y+.35*b,1.6,.8)[:int(SR*d)]; return z
    lazo('publico',murmullo,22,3)
# ───── clima y circuito lejano ─────
def clima():
    def lluvia(d):
        y=hp(lp(ruido(d,2),9000,1),500,1)*.30+bp(ruido(d,2),2500,7000,1)*.25; L=len(y)
        for _ in range(int(420*d)): f=np.exp(R.uniform(np.log(900),np.log(6500))); g=R.exponential(.5); t=T(.02); x=np.sin(2*np.pi*f*t*(1+t*6))*np.exp(-t/R.uniform(.0015,.005))*g; k=R.integers(0,L-len(x)); p=R.random(); y[k:k+len(x),0]+=x*(1-p); y[k:k+len(x),1]+=x*p
        return y+lp(ruido(d,2),320)*1.1
    lazo('lluvia',lluvia,16)
    def viento(d):
        t=T(d); y=0
        for f,g in((190,1.),(330,.7),(620,.4),(1150,.16)): m=np.clip(.55+lp(ruido(d,2),.35)*150*.5,0.05,2.2); y=y+bp(ruido(d,2),f*.7,f*1.4,1)*m*g
        return y+lp(ruido(d,2),110)*1.2
    lazo('viento',viento,20,4)
ui(); carrera(); gente(); clima()
print(sorted(os.listdir(out)))
if len(sys.argv)>3 and os.path.exists(sys.argv[3]): # rumor del circuito, dibujado por motor-prueba.mjs
    solo=''; z,_=sf.read(sys.argv[3]); lazo('rumor',lambda d: hp(espacio(lp(z[:int(SR*d)],2600,1),2.2,.9)[:int(SR*d)],90),28,4,-22)
