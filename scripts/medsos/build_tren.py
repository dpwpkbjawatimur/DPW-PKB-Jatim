# Menyusun data/tren-medsos.js: video TikTok & Reels Instagram lingkup PKB Jatim yang paling banyak ditonton 7 hari terakhir.
# Masukan: tt_tren.txt (handle<TAB>id<TAB>tayangan<TAB>keterangan), ig_reels.txt (handle|kode:tayangan,...), tt_cari.txt (hasil pencarian TikTok)
import json, os, re, sys, datetime as dt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
S=os.path.dirname(os.path.abspath(__file__))+'/'; OUT=S+'../../data/tren-medsos.js'
A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def ig_ts(c):
    n=0
    for ch in c[:11]: n=n*64+A.index(ch)
    return dt.datetime.fromtimestamp(((n>>23)+1314220021721)/1000,dt.timezone.utc)
tt_ts=lambda i: dt.datetime.fromtimestamp(int(i)>>32,dt.timezone.utc)
def num(s):
    s=(s or '').strip().replace(',','')
    m=re.match(r'([\d.]+)\s*(K|M)?$',s,re.I)
    if not m: return 0
    v=float(m.group(1)); return int(v*{'k':1e3,'m':1e6}.get((m.group(2) or '').lower(),1))
SNAP=dt.datetime.fromisoformat(sys.argv[1]) if len(sys.argv)>1 else dt.datetime.now(dt.timezone.utc)
akun=json.load(open(S+'akun.json'))
dpcjs=open(S+'../../data/dpc.js').read()
NAMA={k:n for k,n,_ in re.findall(r'\["([^"]+)","([^"]+)","([^"]+)"\]',dpcjs)}
LINGKUP={'dpwpkbjatim':'DPW PKB Jatim','fraksipkbjatim':'Fraksi PKB DPRD Jatim','pekabemudajatim':'PKB Muda Jatim','dibaliklayar.pkbjatim':'Media PKB Jatim'}
def label(h,plat):
    h0=h.lower()
    if h0 in LINGKUP: return LINGKUP[h0],'dpw'
    for k,(ig,tt,x) in akun.items():
        if (plat=='ig' and ig and ig.lower()==h0) or (plat=='tt' and tt and tt.lower()==h0): return 'DPC PKB '+NAMA.get(k,k).replace('Kab. ',''),k
    return '@'+h,'tokoh'
baru=lambda d:(SNAP-d).total_seconds()<=7*86400 and d<=SNAP
items={}
if os.path.exists(S+'tt_tren.txt'):
    for l in open(S+'tt_tren.txt'):
        p=l.rstrip('\n').split('\t')
        if len(p)<3 or not p[1].isdigit(): continue
        d=tt_ts(p[1])
        if not baru(d): continue
        nm,k=label(p[0],'tt')
        items['tt'+p[1]]=dict(p='tt',h=p[0],nama=nm,k=k,u=f'https://www.tiktok.com/@{p[0]}/video/{p[1]}',t=d.isoformat().replace('+00:00','Z'),v=num(p[2]),m='tayangan',cap=(p[3] if len(p)>3 else ''))
# video DPC dari tt_raw.txt (tayangan tanpa keterangan)
for l in open(S+'tt_raw.txt'):
    p=l.rstrip('\n').split('|')
    if len(p)<4: continue
    h=p[0].strip('/').lstrip('@')
    for x in p[3].split(','):
        i,_,v=x.partition(':')
        if not i.isdigit() or ('tt'+i) in items: continue
        d=tt_ts(i)
        if not baru(d): continue
        nm,k=label(h,'tt')
        items['tt'+i]=dict(p='tt',h=h,nama=nm,k=k,u=f'https://www.tiktok.com/@{h}/video/{i}',t=d.isoformat().replace('+00:00','Z'),v=num(v),m='tayangan',cap='')
if os.path.exists(S+'tt_cari.txt'):
    for l in open(S+'tt_cari.txt'):
        p=l.rstrip('\n').split('\t')
        if len(p)<3 or ('tt'+p[1]) in items: continue
        d=tt_ts(p[1])
        if not baru(d): continue
        nm,k=label(p[0],'tt')
        items['tt'+p[1]]=dict(p='tt',h=p[0],nama=nm,k=k,u=f'https://www.tiktok.com/@{p[0]}/video/{p[1]}',t=d.isoformat().replace('+00:00','Z'),v=num(p[2]),m='suka',cap=(p[3] if len(p)>3 else ''))
if os.path.exists(S+'ig_reels.txt'):
    for l in open(S+'ig_reels.txt'):
        h,_,v=l.strip().partition('|')
        for x in v.split(','):
            c,_,vv=x.partition(':')
            if not c or ('ig'+c) in items: continue
            d=ig_ts(c)
            if not baru(d): continue
            nm,k=label(h,'ig')
            items['ig'+c]=dict(p='ig',h=h,nama=nm,k=k,u=f'https://www.instagram.com/reel/{c}/',t=d.isoformat().replace('+00:00','Z'),v=num(vv),m='tayangan',cap='')
L=sorted(items.values(),key=lambda x:(x['m']=='tayangan',x['v']),reverse=True)
out=dict(diambil=SNAP.isoformat().replace('+00:00','Z'),tt=[x for x in L if x['p']=='tt'][:15],ig=[x for x in L if x['p']=='ig'][:15],
  metode='Video TikTok dan Reels Instagram 7 hari terakhir dari akun DPW, Fraksi, 38 DPC dan tokoh PKB Jatim, ditambah hasil pencarian TikTok "PKB Jatim". Diurutkan menurut jumlah tayangan.')
open(OUT,'w').write('// Ditulis oleh scripts/medsos/build_tren.py\nwindow.TREN_MEDSOS = '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
print('tt',len(out['tt']),'ig',len(out['ig']))
for x in out['tt'][:5]+out['ig'][:5]: print(x['p'],x['nama'],x['v'],x['cap'][:40])
