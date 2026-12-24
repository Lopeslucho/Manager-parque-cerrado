import csv,statistics as st,sys
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/f1db/'
def R(n): return list(csv.DictReader(open(D+'f1db-'+n+'.csv',encoding='utf-8')))
races={x['id']:x for x in R('races')}
q=R('races-qualifying-results')
print('POLES 2026')
for x in q:
    r=races[x['raceId']]
    if r['year']=='2026' and x['positionNumber']=='1':
        print(r['round'],r['circuitId'],x['driverId'],x['q1'],x['q2'],x['q3'],'|',x['time'])
print('SPRINT Q 2026')
for x in R('races-sprint-qualifying-results'):
    r=races[x['raceId']]
    if r['year']=='2026' and x['positionNumber']=='1': print(r['circuitId'],x['driverId'],x['q1'],x['q2'],x['q3'],x['time'])
