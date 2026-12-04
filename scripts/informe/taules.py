import sys, pdfplumber
def cluster(vals, tol=2.0):
    vals = sorted(vals); out=[]
    for v in vals:
        if out and v - out[-1][-1] <= tol: out[-1].append(v)
        else: out.append([v])
    return [sum(c)/len(c) for c in out]
def components(p):
    V = [(l['x0'], l['top'], l['bottom']) for l in p.lines if l['width']<0.5]
    H = [(l['top'], l['x0'], l['x1']) for l in p.lines if l['height']<0.5]
    n = len(V)+len(H); par=list(range(n))
    def f(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for i,(x,t0,t1) in enumerate(V):
        for j,(y,x0,x1) in enumerate(H):
            if x0-2<=x<=x1+2 and t0-2<=y<=t1+2: par[f(i)]=f(len(V)+j)
    groups={}
    for i in range(n): groups.setdefault(f(i),[]).append(i)
    comps=[]
    for g in groups.values():
        vs=[V[i] for i in g if i<len(V)]; hs=[H[i-len(V)] for i in g if i>=len(V)]
        if not vs or not hs: continue
        xs=cluster([v[0] for v in vs]); ys=cluster([h[0] for h in hs])
        comps.append((xs,ys))
    comps.sort(key=lambda c:(round(c[1][0]/40),c[0][0]))
    return comps
if __name__=='__main__':
    pdf=pdfplumber.open(sys.argv[1])
    for pg in map(int, sys.argv[2:]):
        print('PAGE',pg)
        for xs,ys in components(pdf.pages[pg-1]):
            w=[round(b-a,1) for a,b in zip(xs,xs[1:])]
            print('  xs',[round(x,1) for x in xs],'w',w,'rows',len(ys)-1,'y',round(ys[0],1),'-',round(ys[-1],1))
