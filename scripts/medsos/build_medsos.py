# Menyusun data/medsos.js dari hasil ambil data profil publik (IG, TikTok, X, Facebook)
import json, re, math, datetime as dt, sys
import os
S=os.path.dirname(os.path.abspath(__file__))+'/'; OUT=sys.argv[1] if len(sys.argv)>1 else S+'../../data/medsos.js'
SNAP=dt.datetime(2026,12,18,13,30,tzinfo=dt.timezone.utc)  # waktu pengambilan
A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def ig_ts(c):
    n=0
    for ch in c[:11]: n=n*64+A.index(ch)
    return dt.datetime.fromtimestamp(((n>>23)+1314220021721)/1000,dt.timezone.utc)
tt_ts=lambda i: dt.datetime.fromtimestamp(int(i)>>32,dt.timezone.utc)
x_ts=lambda i: dt.datetime.fromtimestamp(((int(i)>>22)+1288834974657)/1000,dt.timezone.utc)
def num(s):
    s=(s or '').strip()
    if not s or s=='NOTFOUND': return None
    m=re.match(r'([\d.,]+)\s*(K|M|rb|jt)?$',s,re.I)
    if not m: return None
    v,u=m.groups()
    if u:
        v=float(v.replace(',','.')); return int(round(v*{'k':1e3,'m':1e6,'rb':1e3,'jt':1e6}[u.lower()]))
    return int(v.replace(',','').replace('.',''))
akun=json.load(open(S+'akun.json')); fb=json.load(open(S+'fb.json'))
def rows(f):
    d={}
    for l in open(S+f):
        p=l.rstrip('\n').split('|'); d[p[0].strip('/').lstrip('@').lower()]=p
    return d
IG,TT,X=rows('ig_raw.txt'),rows('tt_raw.txt'),rows('x_raw.txt')
REEL={}
if os.path.exists(S+'ig_reels.txt'):
    for l in open(S+'ig_reels.txt'):
        h,_,v=l.strip().partition('|'); REEL[h.lower()]=[x.split(':') for x in v.split(',') if ':' in x]
FBR={}
if os.path.exists(S+'fb_raw.txt'):
    for l in open(S+'fb_raw.txt'):
        p=l.rstrip('\n').split('|')
        if len(p)>=3 and p[1]!='ERR': FBR[p[0].lower()]=p
def fb_age(t):  # '20 jam', '3 hari', '1hari', 'kemarin', '15 mnt' -> hari
    t=t.lower().replace(' ','')
    m=re.match(r'(\d+)(mnt|m|j|jam|h|hari|mgg)$',t)
    if t.startswith('kemarin'): return 1
    if not m:
        BL=['jan','feb','mar','apr','mei','jun','jul','agu','sep','okt','nov','des']
        m2=re.match(r'(\d{1,2})([a-z]+?)(\d{4})?(pukul.*)?$',t)
        if m2 and m2.group(2)[:3] in BL:
            th=int(m2.group(3) or SNAP.year)
            try: d=dt.datetime(th,BL.index(m2.group(2)[:3])+1,int(m2.group(1)),tzinfo=dt.timezone.utc)
            except ValueError: return None
            if d>SNAP: d=d.replace(year=d.year-1)
            return (SNAP-d).days
        return None
    n,u=int(m.group(1)),m.group(2)
    return {'mnt':n/1440,'m':n/1440,'j':n/24,'jam':n/24,'h':n,'hari':n,'mgg':7*n}[u]
def act(dates):
    dates=sorted([d for d in dates if d<=SNAP],reverse=True)
    age=lambda d:(SNAP-d).total_seconds()/86400
    return dict(p7=sum(age(d)<=7 for d in dates),p30=sum(age(d)<=30 for d in dates),last=dates[0].date().isoformat() if dates else None)
YT={}
for l in open(S+'yt_raw.txt'):
    k,h,sub,v=l.rstrip('\n').split('|'); YT[k]=(h,sub,[x.split('~') for x in v.split(',') if x])
UNIT={'h':1/24,'d':1,'w':7,'mo':30,'y':365}
def rel(r):
    m=re.match(r'(\d+)(mo|[hdwy])',r); return dt.timedelta(days=int(m.group(1))*UNIT[m.group(2)]) if m else None
res={}; feed=[]
for k,(ig,tt,x) in akun.items():
    r={}
    p=IG.get(ig.lower()) if ig else None
    if p and len(p)>=4 and p[1]!='NOTFOUND':
        r['ig']=dict(h=ig,fol=num(p[2]),posts=num(p[1]),**act([ig_ts(c) for c in p[3].split(',') if c]))
        feed+=[(ig_ts(c),k,'ig','https://www.instagram.com/p/'+c+'/') for c in p[3].split(',') if c]
        rv=REEL.get(ig.lower(),[])
        r['ig']['views7']=sum(num(v) or 0 for c,v in rv if (SNAP-ig_ts(c)).total_seconds()<=7*86400)
    p=TT.get(tt.lower()) if tt else None
    if p and len(p)>=4 and p[1]!='NOTFOUND':
        vids=[(tt_ts(a.split(':')[0]),num(a.split(':')[1]) or 0) for a in p[3].split(',') if ':' in a]
        rec=[v for d,v in vids if (SNAP-d).days<=30] or [v for d,v in sorted(vids,reverse=True)[:5]]
        rec=sorted(rec); med=rec[len(rec)//2] if rec else 0
        feed+=[(d,k,'tt','https://www.tiktok.com/@'+tt+'/video/'+a.split(':')[0],v) for (d,v),a in zip(vids,[a for a in p[3].split(',') if ':' in a])]
        v7=sum(v for d,v in vids if d<=SNAP and (SNAP-d).total_seconds()<=7*86400)
        r['tt']=dict(h=tt,fol=num(p[1]),likes=num(p[2]),views=med,views7=v7,**act([d for d,_ in vids]))
    p=X.get(x.lower()) if x else None
    if p and len(p)>=3 and p[1]!='NOTFOUND':
        its=[i.split(':') for i in (p[3].split(',') if len(p)>3 else []) if i]
        ids=[i[0] for i in its]
        feed+=[(x_ts(i),k,'x','https://x.com/'+x+'/status/'+i) for i in ids]
        eng7=sum(int(i[1]) for i in its if len(i)>1 and i[1].isdigit() and (SNAP-x_ts(i[0])).total_seconds()<=7*86400)
        r['x']=dict(h=x,fol=num(p[2]) or 0,posts=num(p[1]) or 0,eng7=eng7,**act([x_ts(i) for i in ids]))
    if k in YT:
        h,sub,vs=YT[k]; ds=[SNAP-rel(r) for _,r,_ in vs if rel(r)]
        r['yt']=dict(h=h,fol=num(sub) or 0,**act(ds))
        if ds: r['yt']['lastApprox']=vs[0][1]
    if k in fb:
        h,f=fb[k]; r['fb']=dict(h=h,fol=f)
        q=FBR.get(h.lower())
        if q:
            f2=num(q[1].replace(' ','')) if q[1] else None
            if f2: r['fb']['fol']=f2
            ps=[x for x in q[2].split(',') if x]
            eng=0; ages=[]
            for x in ps:
                rc,_,t=x.partition('@'); a,_,b=rc.partition('/')
                ag=fb_age(t) if t else None
                if ag is not None: ages.append(ag)
                if ag is None or ag<=30: eng+=int(a or 0)+int(b or 0)
            r['fb'].update(eng=eng,p7=sum(1 for a in ages if a<=7),p30=sum(1 for a in ages if a<=30))
            if ages: r['fb']['last']=(SNAP-dt.timedelta(days=min(ages))).date().isoformat()
    res[k]=r
# skor
def pr(vals):  # peringkat persentil 0-100
    s=sorted(vals); n=len(s)
    return [round(100*(sum(v>x for x in s)+0.5*(s.count(v)-1))/(n-1)) if n>1 else 100 for v in vals]
keys=list(res)
fol=[sum((res[k].get(p) or {}).get('fol') or 0 for p in ('ig','tt','x','fb','yt')) for k in keys]
lik=[(res[k].get('tt') or {}).get('likes') or 0 for k in keys]
p7=[sum((res[k].get(p) or {}).get('p7',0) for p in ('ig','tt','x','yt','fb')) for k in keys]
p30=[sum((res[k].get(p) or {}).get('p30',0) for p in ('ig','tt','x','yt','fb')) for k in keys]
views=[(res[k].get('tt') or {}).get('views') or 0 for k in keys]
vr=[v/max(100,(res[k].get('tt') or {}).get('fol') or 0) for k,v in zip(keys,views)]
plat=[sum(1 for p in ('ig','tt','x','yt','fb') if (res[k].get(p) or {}).get('p30',0)>0 or (p=='fb' and (res[k].get('fb') or {}).get('eng',0)>0)) for k in keys]
# insight = jangkauan 7 hari terakhir: tayangan TikTok + interaksi X (balas/repost/suka) dari unggahan <=7 hari, plus rasio tayangan/pengikut
v7=[(res[k].get('tt') or {}).get('views7',0)+(res[k].get('ig') or {}).get('views7',0) for k in keys]
e7=[(res[k].get('x') or {}).get('eng7',0) for k in keys]
fbe=[(res[k].get('fb') or {}).get('eng',0) for k in keys]
vr7=[v/max(100,((res[k].get('tt') or {}).get('fol') or 0)+((res[k].get('ig') or {}).get('fol') or 0)) for k,v in zip(keys,v7)]
# insight = jangkauan 7 hari: tayangan video TikTok + Reels IG (7 hari), rasio tayangan/pengikut, interaksi Facebook (postingan terbaru), interaksi X 7 hari
ins=[ 0.45*a+0.15*b+0.25*c+0.15*d for a,b,c,d in zip(pr([math.log1p(v) for v in v7]),pr(vr7),pr([math.log1p(v) for v in fbe]),pr(e7))]
kua=[ 0.6*a+0.4*b for a,b in zip(pr([v for v in views]),pr(vr))]
kun=[ 0.4*a+0.4*b+0.2*min(c,3)*100/3 for a,b,c in zip(pr(p7),pr(p30),plat)]
for i,k in enumerate(keys):
    lasts=[(res[k].get(p) or {}).get('last') for p in ('ig','tt','x','fb')]; lasts=[l for l in lasts if l]
    last=max(lasts) if lasts else None
    age=(SNAP.date()-dt.date.fromisoformat(last)).days if last else None
    res[k]['skor']=dict(insight=round(ins[i]),kuantitas=round(kun[i]),total=round(0.5*ins[i]+0.5*kun[i]),
        pengikut=fol[i],tayang7=v7[i],interaksi7=e7[i],fbInteraksi=fbe[i],p7=p7[i],p30=p30[i],last=last,umur=age,platformAktif=plat[i])
feed=sorted([f for f in feed if f[0]<=SNAP],key=lambda f:f[0],reverse=True)[:80]
feed=[dict(t=f[0].isoformat().replace('+00:00','Z'),k=f[1],p=f[2],u=f[3],**({'v':f[4]} if len(f)>4 else {})) for f in feed]
out=dict(feed=feed,diambil=SNAP.isoformat().replace('+00:00','Z'),metode='Dibaca dari profil publik Instagram, TikTok, X dan Facebook (12 unggahan terbaru IG, ±30 video TikTok, linimasa X).',dpc=res)
open(OUT,'w').write('// Snapshot medsos DPC. Dibuat oleh scripts/build_medsos.py dari data profil publik.\nwindow.MEDSOS = '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
top=sorted(keys,key=lambda k:-res[k]['skor']['total'])
for k in top: s=res[k]['skor']; print(k,s['total'],s['insight'],s['kuantitas'],s['pengikut'],s['p7'],s['p30'],s['last'])
