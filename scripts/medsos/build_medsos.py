# Menyusun data/medsos.js dari hasil ambil data profil publik (IG, TikTok, X, Facebook)
import json, re, math, datetime as dt, sys
import os
S=os.path.dirname(os.path.abspath(__file__))+'/'; OUT=sys.argv[1] if len(sys.argv)>1 else S+'../../data/medsos.js'
SNAP=dt.datetime(2026,12,16,6,30,tzinfo=dt.timezone.utc)  # waktu pengambilan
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
    res[k]=r
# skor
def pr(vals):  # peringkat persentil 0-100
    s=sorted(vals); n=len(s)
    return [round(100*(sum(v>x for x in s)+0.5*(s.count(v)-1))/(n-1)) if n>1 else 100 for v in vals]
keys=list(res)
fol=[sum((res[k].get(p) or {}).get('fol') or 0 for p in ('ig','tt','x','fb','yt')) for k in keys]
lik=[(res[k].get('tt') or {}).get('likes') or 0 for k in keys]
p7=[sum((res[k].get(p) or {}).get('p7',0) for p in ('ig','tt','x','yt')) for k in keys]
p30=[sum((res[k].get(p) or {}).get('p30',0) for p in ('ig','tt','x','yt')) for k in keys]
views=[(res[k].get('tt') or {}).get('views') or 0 for k in keys]
vr=[v/max(100,(res[k].get('tt') or {}).get('fol') or 0) for k,v in zip(keys,views)]
plat=[sum(1 for p in ('ig','tt','x','yt') if (res[k].get(p) or {}).get('p30',0)>0) for k in keys]
# insight = jangkauan 7 hari terakhir: tayangan TikTok + interaksi X (balas/repost/suka) dari unggahan <=7 hari, plus rasio tayangan/pengikut
v7=[(res[k].get('tt') or {}).get('views7',0) for k in keys]
e7=[(res[k].get('x') or {}).get('eng7',0) for k in keys]
vr7=[v/max(100,(res[k].get('tt') or {}).get('fol') or 0) for k,v in zip(keys,v7)]
ins=[ 0.6*a+0.25*b+0.15*c for a,b,c in zip(pr([math.log1p(v) for v in v7]),pr(vr7),pr(e7))]
kua=[ 0.6*a+0.4*b for a,b in zip(pr([v for v in views]),pr(vr))]
kun=[ 0.4*a+0.4*b+0.2*min(c,3)*100/3 for a,b,c in zip(pr(p7),pr(p30),plat)]
for i,k in enumerate(keys):
    lasts=[(res[k].get(p) or {}).get('last') for p in ('ig','tt','x')]; lasts=[l for l in lasts if l]
    last=max(lasts) if lasts else None
    age=(SNAP.date()-dt.date.fromisoformat(last)).days if last else None
    res[k]['skor']=dict(insight=round(ins[i]),kuantitas=round(kun[i]),total=round(0.5*ins[i]+0.5*kun[i]),
        pengikut=fol[i],tayang7=v7[i],interaksi7=e7[i],p7=p7[i],p30=p30[i],last=last,umur=age,platformAktif=plat[i])
feed=sorted([f for f in feed if f[0]<=SNAP],key=lambda f:f[0],reverse=True)[:80]
feed=[dict(t=f[0].isoformat().replace('+00:00','Z'),k=f[1],p=f[2],u=f[3],**({'v':f[4]} if len(f)>4 else {})) for f in feed]
out=dict(feed=feed,diambil=SNAP.isoformat().replace('+00:00','Z'),metode='Dibaca dari profil publik Instagram, TikTok, X dan Facebook (12 unggahan terbaru IG, ±30 video TikTok, linimasa X).',dpc=res)
open(OUT,'w').write('// Snapshot medsos DPC. Dibuat oleh scripts/build_medsos.py dari data profil publik.\nwindow.MEDSOS = '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
top=sorted(keys,key=lambda k:-res[k]['skor']['total'])
for k in top: s=res[k]['skor']; print(k,s['total'],s['insight'],s['kuantitas'],s['pengikut'],s['p7'],s['p30'],s['last'])
