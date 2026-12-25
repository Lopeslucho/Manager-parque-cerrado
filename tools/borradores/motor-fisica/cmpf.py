import re,subprocess,math,statistics as st
for t in ('n1','n2','n3'):
    o=subprocess.run(['python3','pfit.py',t],capture_output=True,text=True).stdout.split('\n')[1]
    p=[(a,float(b),float(c)) for a,b,c in re.findall(r"([a-z-]+) (\d+)/(\d+) \(",o)]
    print(t,'error medio |log| por pista',round(st.mean(abs(math.log(c/b)) for _,b,c in p),3),'|dif| pases',round(st.mean(abs(c-b) for _,b,c in p),1),'corr',round(st.correlation([math.log(b) for _,b,c in p],[math.log(c) for _,b,c in p]),2),'pistas',len(p))
