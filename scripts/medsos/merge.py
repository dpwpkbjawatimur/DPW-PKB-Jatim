# Gabungkan hasil baca baru ke file mentah: python3 merge.py ig|tt|x file_baru.txt
import sys,os
D=os.path.dirname(os.path.abspath(__file__))+'/'
plat,new=sys.argv[1],sys.argv[2]; f=D+{'ig':'ig_raw.txt','tt':'tt_raw.txt','x':'x_raw.txt'}[plat]
rows={};order=[]
for l in open(f):
    p=l.rstrip('\n').split('|');k=p[0].lower()
    if k not in rows: order.append(k)
    rows[k]=p
def key(i):
    if plat=='ig':
        A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';n=0
        for c in i[:11]: n=n*64+A.index(c)
        return n>>23
    return int(i.split(':')[0])
for l in open(new):
    l=l.strip()
    if not l or 'NOTFOUND' in l: continue
    p=l.split('|');k=p[0].lower();o=rows.get(k)
    while len(p)<4: p.append('')
    items={}
    if o and len(o)>3:
        for i in o[3].split(','):
            if i: items[i.split(':')[0]]=i
    for i in p[3].split(','):
        if i: items[i.split(':')[0]]=i
    p[3]=','.join(sorted(items.values(),key=key,reverse=True)[:30])
    if o:
        for j in (1,2):
            if not p[j]: p[j]=o[j]
    if k not in rows: order.append(k)
    rows[k]=p[:4]+([''] if plat=='x' else [])
open(f,'w').write(''.join('|'.join(rows[k])+'\n' for k in order))
print('ok',plat,len(order))
