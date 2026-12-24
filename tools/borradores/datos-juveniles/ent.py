import re,sys
L=open(sys.argv[1],encoding='utf8').read().split('\n'); a,b=int(sys.argv[2]),int(sys.argv[3]); s='\n'.join(L[a:b])
s=re.sub(r'\n(?!\|-)',' ',s); 
print(re.sub(r'\{\{motorsport class\|(\w)\w*\}\}',r'(\1)',re.sub(r'rowspan ?= ?"?\d+"?|nowrap|\{\{efn[^{}]*\}\}','',s)).replace('\n|-',' ').replace('| |','|')[:int(sys.argv[4])])
