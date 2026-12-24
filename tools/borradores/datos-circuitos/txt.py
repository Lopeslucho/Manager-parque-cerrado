import sys,re,html,subprocess,hashlib,os
D='/tmp/claude-0/s/446207330628/scratchpad/circuitos/inv/web/'; os.makedirs(D,exist_ok=True)
def get(u):
    f=D+hashlib.md5(u.encode()).hexdigest()+'.html'
    if not os.path.exists(f) or os.path.getsize(f)<500:
        subprocess.run(['curl','-sL','-m','40','--compressed','-A','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126 Safari/537.36','-o',f,u])
    return open(f,encoding='utf-8',errors='replace').read() if os.path.exists(f) else ''
def text(h):
    h=re.sub(r'(?is)<(script|style|noscript|svg)[^>]*>.*?</\1>',' ',h); h=re.sub(r'(?i)</(p|div|li|h\d|tr|table)>|<br[^>]*>','\n',h); h=re.sub(r'(?i)</t[dh]>',' | ',h); h=re.sub(r'<[^>]+>','',h)
    return re.sub(r'\n\s*\n+','\n',re.sub(r'[ \t\xa0]+',' ',html.unescape(h)))
if __name__=='__main__':
    t=text(get(sys.argv[1])); pat=sys.argv[2] if len(sys.argv)>2 else None
    if not pat: print(t[:4000])
    else:
        L=t.split('\n')
        n=0
        for l in L:
            if re.search(pat,l,re.I): print('·',l.strip()[:600]); n+=1
            if n>=int(sys.argv[3]) if len(sys.argv)>3 else n>=40: break
