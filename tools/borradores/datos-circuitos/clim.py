import json,statistics as st
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/power/'
def clim(c):
    d=json.load(open(D+c+'.json'))['properties']['parameter']; o={}
    for m in range(1,13):
        ks=[k for k in d['T2M_MAX'] if int(k[4:6])==m and d['T2M_MAX'][k]>-90]
        f=lambda p:[d[p][k] for k in ks if d[p][k]>-90]
        pr=f('PRECTOTCORR')
        o[m]=dict(min=st.mean(f('T2M_MIN')),max=st.mean(f('T2M_MAX')),rain=sum(x>=1 for x in pr)/len(pr),hum=st.mean(f('RH2M')),wind=st.mean(f('WS10M'))*3.6)
    return o
if __name__=='__main__':
    for c,ms in {'albert-park':[3,4],'shanghai':[3,4],'suzuka':[3,4],'bahrain':[3,4],'jeddah':[3,4],'miami':[5],'montreal':[5,6],'monaco':[6],'barcelona':[6],'red-bull-ring':[6,7],'silverstone':[7],'spa':[7],'hungaroring':[7],'zandvoort':[8],'monza':[9],'madring':[9],'baku':[9],'singapore':[10],'cota':[10],'mexico':[10,11],'interlagos':[11],'las-vegas':[11],'lusail':[11,12],'yas-marina':[12],'portimao':[6],'istanbul':[10],'kyalami':[3],'buenos-aires':[3],'sepang':[10]}.items():
        o=clim(c)
        for m in ms: print(c,m,{k:round(v,2) for k,v in o[m].items()})
