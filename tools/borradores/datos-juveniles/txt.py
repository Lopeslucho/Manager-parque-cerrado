import re,html,sys
t=open(sys.argv[1],encoding='utf8',errors='ignore').read()
t=re.sub(r'<script.*?</script>|<style.*?</style>','',t,flags=re.S); t=re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','|',t))); print(re.sub(r'(\| ?)+','|',t))
