# Gabungkan hasil baca FB baru: python3 fb_merge.py file_baru.txt
# Baris: handle|pengikut|suka/komentar[@waktu],...  Data lama dipertahankan bila total baru < 70% total lama.
import sys,os
D=os.path.dirname(os.path.abspath(__file__))+'/';f=D+'fb_raw.txt'
rows={};order=[]
for l in open(f):
    p=l.rstrip('\n').split('|');rows[p[0]]=p;order.append(p[0])
def tot(s): return sum(int(x.split('@')[0].split('/')[0])+int(x.split('@')[0].split('/')[1]) for x in s.split(',') if '/' in x)
for l in open(sys.argv[1]):
    l=l.strip()
    if not l or 'ERR' in l: continue
    p=l.split('|');k=p[0];o=rows.get(k)
    if o:
        if not p[1].strip(): p[1]=o[1]
        if tot(p[2])<0.7*tot(o[2]): print('pertahankan lama',k,tot(p[2]),tot(o[2]));p[2]=o[2]
    else: order.append(k)
    rows[k]=p[:3]
open(f,'w').write(''.join('|'.join(rows[k])+'\n' for k in order));print('ok fb',len(order))
