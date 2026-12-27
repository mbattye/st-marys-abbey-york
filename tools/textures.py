"""Generates every surface texture used by the scene. All are original and tile seamlessly.
   python3 tools/textures.py"""
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
OUT=os.path.join(os.path.dirname(__file__),'..','assets','tex'); rng=np.random.default_rng(1270)
def noise(n,beta=2.0,lo=1,hi=1e9,seed=None):
    r=np.random.default_rng(seed) if seed is not None else rng
    f=np.fft.fft2(r.standard_normal((n,n))); k=np.hypot(*np.meshgrid(np.fft.fftfreq(n)*n,np.fft.fftfreq(n)*n))
    k[0,0]=1; a=k**(-beta/2); a[(k<lo)|(k>hi)]=0; a[0,0]=0
    x=np.real(np.fft.ifft2(f*a)); return x/x.std()
def n01(x,s=2.5): return np.clip(x/(2*s)+.5,0,1)
def normals(h,strength):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*strength; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*strength
    nx,ny=-dx,dy; l=np.sqrt(nx**2+ny**2+1); return nx/l*.5+.5,ny/l*.5+.5
def save(name,rgb,q=88):
    if rgb.dtype!=np.uint8: rgb=(np.clip(rgb,0,1)*255+.5).astype(np.uint8)
    Image.fromarray(rgb).save(f'{OUT}/{name}.webp',quality=q,method=6); print(name,os.path.getsize(f'{OUT}/{name}.webp')//1024,'KB')
def mix(a,b,t): return a*(1-t[...,None])+b*t[...,None]
C=lambda *c: np.array(c,float)

def ashlar(n=2048,size=4.0):
    px=n/size; wob=nd.gaussian_filter(rng.standard_normal((n,n)),6,mode='wrap'); wob/=wob.std()
    cs=rng.uniform(.25,.37,13); cs=np.round(np.cumsum(cs/cs.sum())*n).astype(int); cs[-1]=n
    d=np.full((n,n),1e3); idv=np.zeros((n,n)); tone=np.zeros((n,n)); tilt=np.zeros((n,n)); y0=0; yy,xx=np.mgrid[0:n,0:n]
    for y1 in cs:
        w=rng.uniform(.34,.85,60); w=w[:int(np.searchsorted(np.cumsum(w),size))+1]; e=np.round(np.cumsum(w/w.sum())*n).astype(int)
        off=rng.integers(0,n); x0=0
        for x1 in e:
            xs=(np.arange(x0,x1)+off)%n; h,wd=y1-y0,x1-x0
            by,bx=np.mgrid[0:h,0:wd]; dd=np.minimum(np.minimum(by,h-1-by),np.minimum(bx,wd-1-bx))
            r=5; cx=np.minimum(bx,wd-1-bx); cy=np.minimum(by,h-1-by); m=(cx<r*2)&(cy<r*2); dd=np.where(m,np.minimum(dd,2*r-np.hypot(2*r-cx,2*r-cy)),dd)
            d[y0:y1,xs]=dd; tone[y0:y1,xs]=rng.normal(); idv[y0:y1,xs]=rng.random()
            tilt[y0:y1,xs]=rng.normal(0,.6)*(bx/wd-.5)+rng.normal(0,.6)*(by/h-.5); x0=x1
        y0=y1
    d=d+wob*.9; joint=np.clip(1-(d-2.0)/3.0,0,1)
    big=noise(n,2.6,1,60); mid=noise(n,1.8,8,300); fine=noise(n,.8,100,1000)
    tool=nd.gaussian_filter(rng.standard_normal((n,n)),(9,.9),mode='wrap'); tool/=tool.std()
    pits=np.clip(n01(noise(n,1.2,60,500))-.80,0,1)*5; pits=np.clip(pits,0,1)
    base=C(.79,.735,.62); warm=C(.80,.68,.50); pale=C(.87,.83,.745); grey=C(.66,.63,.56)
    t=n01(tone); a=mix(np.broadcast_to(base,(n,n,3)),warm,np.clip(t-.52,0,1)*1.6); a=mix(a,pale,np.clip(.45-t,0,1)*1.7); a=mix(a,grey,np.clip(idv-.8,0,1)*2.6)
    a*= (1+.045*mid+.025*fine+.05*np.clip(big,-2,2))[...,None]; a=mix(a,C(.55,.47,.34),np.clip(mid-1.1,0,1)*.35); a=mix(a,a*.62,pits*.8)
    a=mix(a,C(.72,.68,.59),joint*.75); a*= (1-.28*np.clip(1-abs(d-3)/2.2,0,1))[...,None]
    h=-joint*3.2+tilt*2.2+mid*.35+fine*.22+tool*.18-pits*2.2
    nx,ny=normals(h,.42); save('ashlar_c',a,86); save('ashlar_n',np.dstack([nx,ny,joint]),90)

def rubble(n=1024):
    k=230; p=rng.random((k,2))*n; P=np.vstack([p+[i*n,j*n] for i in(-1,0,1) for j in(-1,0,1)]); ids=np.tile(np.arange(k),9)
    from scipy.spatial import cKDTree
    wx=noise(n,2.4,2,60)*7; wy=noise(n,2.4,2,60)*7; yy,xx=np.mgrid[0:n,0:n]
    dd,ii=cKDTree(P).query(np.stack([(xx+wx).ravel(),((yy+wy)*1.35).ravel()%n],1),k=2); 
    e=(dd[:,1]-dd[:,0]).reshape(n,n); idd=ids[ii[:,0]].reshape(n,n); tone=rng.random(k)[idd]
    mid=noise(n,1.8,6,200); fine=noise(n,.9,60,500); stone=np.clip(e/14,0,1)
    a=mix(np.broadcast_to(C(.60,.545,.44),(n,n,3)),C(.70,.63,.50),tone); a=mix(a,C(.48,.45,.39),np.clip(tone-.7,0,1)*3)
    a*=(1+.09*mid+.05*fine)[...,None]; a=mix(C(.42,.38,.31)*np.ones((n,n,3)),a,stone); a=mix(a,C(.35,.38,.22),np.clip(noise(n,2.4,2,60)-.7,0,1)*.5)
    h=np.sqrt(stone)*7+mid*.9+fine*.5+tone*3; nx,ny=normals(h,.38); save('rubble_c',a,84); save('rubble_n',np.dstack([nx,ny,1-stone]),88)

def grass(n=1024):
    a=np.zeros((n,n)); img=Image.new('RGB',(n,n),(62,84,34)); dr=ImageDraw.Draw(img)
    cols=[(70,98,36),(88,118,44),(104,132,54),(58,84,30),(122,142,66),(142,146,84)]
    for i in range(52000):
        x,y=rng.random(2)*n; an=rng.random()*6.283; L=rng.uniform(5,17); c=cols[min(5,int(rng.random()**1.6*6))]; f=.55+.6*i/52000; c=tuple(int(min(255,v*f)) for v in c)
        for ox in(-n,0,n):
            for oy in(-n,0,n):
                if -20<x+ox<n+20 and -20<y+oy<n+20: dr.line([x+ox,y+oy,x+ox+np.cos(an)*L,y+oy+np.sin(an)*L],fill=c,width=1 if i%3 else 2)
    a=np.asarray(img)/255.; a=a*(1+.09*np.clip(noise(n,2.2,1,30),-2,2))[...,None]
    h=nd.gaussian_filter(a[...,1],.8,mode='wrap')*14; nx,ny=normals(h,.5); save('grass_c',a,80); save('grass_n',np.dstack([nx,ny,np.zeros((n,n))]),80)

def lead(n=1024):  # 3m tile: lead sheets with rolls every 0.6 m and laps
    yy,xx=np.mgrid[0:n,0:n]/n; u=(xx*5)%1; roll=np.exp(-((u-.5)/.05)**2); lap=np.exp(-(((yy*2+np.floor(xx*5)%2*.5)%1-.02)/.012)**2)
    big=noise(n,2.4,1,40); fine=noise(n,1.2,20,500); streak=nd.gaussian_filter1d(rng.standard_normal((n,n)),60,axis=0,mode='wrap'); streak/=streak.std()
    a=np.ones((n,n,3))*C(.44,.46,.48); a*=(1+.09*big+.05*fine+.06*streak+.10*roll)[...,None]; a=mix(a,C(.66,.67,.66),np.clip(streak-1,0,1)*.35); a*=(1-.35*lap)[...,None]
    h=roll*16+lap*4+big*1.2+fine*.3; nx,ny=normals(h,.3); save('lead_c',a,82); save('lead_n',np.dstack([nx,ny,roll]),86)

def timber(n=1024):
    g=nd.gaussian_filter1d(rng.standard_normal((n,n)),70,axis=0,mode='wrap'); g=nd.gaussian_filter1d(g,1.1,axis=1,mode='wrap'); g/=g.std()
    b=noise(n,2.2,1,20); plank=((np.mgrid[0:n,0:n][1]/n*6)%1); j=np.exp(-(np.minimum(plank,1-plank)/.012)**2)
    a=np.ones((n,n,3))*C(.36,.235,.13); a*=(1+.2*g+.1*b)[...,None]; a*=(1-.65*j)[...,None]
    nx,ny=normals(g*1.1-j*6,.35); save('timber_c',a,82); save('timber_n',np.dstack([nx,ny,j]),84)

def tiles(n=1024):  # 8x8 inlaid earthenware tiles, 4-tile roundel repeats, limestone bands
    s=n//8; S=2; ss=s*S; big=Image.new('RGB',(n*S,n*S)); 
    red=(122,58,34); cream=(206,170,108); dark=(52,42,34); green=(66,82,56)
    def tile(kind):
        im=Image.new('RGB',(ss,ss),dark if kind=='k' else green if kind=='g' else red); d=ImageDraw.Draw(im); q=ss
        if kind=='ring':
            for r,c in((.98,cream),(.86,red),(.78,cream),(.72,red)): d.ellipse([-r*q,-r*q,r*q,r*q],fill=c)
            for a in(22,45,68):
                x,y=np.cos(np.radians(a))*.46*q,np.sin(np.radians(a))*.46*q; d.ellipse([x-.1*q,y-.1*q,x+.1*q,y+.1*q],fill=cream)
            d.ellipse([-.24*q,-.24*q,.24*q,.24*q],fill=cream); d.polygon([(.8*q,.8*q),(.98*q,.72*q),(.98*q,.98*q),(.72*q,.98*q)],fill=cream)
        if kind=='fleur':
            c=q/2; d.ellipse([c-.09*q,.12*q,c+.09*q,.62*q],fill=cream)
            for sx in(-1,1): d.arc([c+sx*.21*q-.17*q,.22*q,c+sx*.21*q+.17*q,.66*q],0 if sx<0 else 120,240 if sx>0 else 360,fill=cream,width=int(.08*q))
            d.rectangle([.3*q,.60*q,.7*q,.67*q],fill=cream); d.polygon([(c,.66*q),(.36*q,.88*q),(.64*q,.88*q)],fill=cream); d.rectangle([.04*q,.04*q,.96*q,.96*q],outline=cream,width=int(.03*q))
        return im
    ring,fl,k,g=tile('ring'),tile('fleur'),tile('k'),tile('g')
    for i in range(8):
        for j in range(8):
            bi,bj=i//2,j//2
            if (bi+bj)%2==0: t=ring.rotate({(1,1):0,(1,0):270,(0,0):180,(0,1):90}[(i%2,j%2)]) if False else ring
            else: t=fl if (i+j)%2 else (k if (bi%2) else g)
            if (bi+bj)%2==0:
                t=ring
                if i%2==0: t=t.transpose(Image.FLIP_LEFT_RIGHT)
                if j%2==0: t=t.transpose(Image.FLIP_TOP_BOTTOM)
            big.paste(t,(i*ss,j*ss))
    a=np.asarray(big.resize((n,n),Image.LANCZOS))/255.; yy,xx=np.mgrid[0:n,0:n]; e=np.minimum(np.minimum(xx%s,s-1-xx%s),np.minimum(yy%s,s-1-yy%s)); j=np.clip(1-(e-1)/2.,0,1)
    tone=np.repeat(np.repeat(rng.normal(0,1,(8,8)),s,0),s,1); fine=noise(n,1.4,10,400)
    a=a*(1+.09*tone+.08*fine)[...,None]; a=mix(a,C(.5,.45,.37),j*.8); a=mix(a,C(.45,.36,.27),np.clip(noise(n,2,3,100)-.9,0,1)*.4)
    h=-j*3+tone*.5+fine*.3; nx,ny=normals(h,.3); save('tiles_c',a,84); save('tiles_n',np.dstack([nx,ny,j]),86)

def glass(w=384,h=1536):
    S=1; sheet=Image.new('RGB',(w*4,h)); ruby=[(196,22,30),(160,14,26)]; blue=[(28,70,196),(18,46,158),(46,104,214)]; gold=[(240,186,54),(222,160,40)]; grn=[(40,130,70),(28,104,60)]; pur=[(120,52,128)]; wht=[(226,232,214),(212,222,200),(236,236,220),(200,214,196)]
    pick=lambda L: L[rng.integers(len(L))]
    def jig(c,s=.10): f=1+rng.normal(0,s); return tuple(int(max(0,min(255,v*f))) for v in c)
    for v in range(4):
        im=Image.new('RGB',(w,h),(230,234,216)); d=ImageDraw.Draw(im); lead=(10,10,12)
        # grisaille quarries
        dx,dy=48,72
        for r in range(-1,h//(dy//2)+2):
            for c in range(-1,w//dx+2):
                cx=c*dx+(r%2)*dx/2; cy=r*dy/2; col=jig(pick(wht),.05)
                if rng.random()<.05: col=jig(pick(gold+grn+ruby))
                d.polygon([(cx,cy-dy/2),(cx+dx/2,cy),(cx,cy+dy/2),(cx-dx/2,cy)],fill=col,outline=lead,width=2)
                d.line([(cx,cy+16),(cx,cy-10)],fill=(120,112,84),width=2); d.arc([cx-9,cy-14,cx,cy-2],90,330,fill=(120,112,84),width=2); d.arc([cx,cy-14,cx+9,cy-2],210,90,fill=(120,112,84),width=2)
        per=384
        for k in range(0,h//per+1):
            cy=k*per+per/2; cx=w/2; bg=blue if (k+v)%2 else ruby; alt=ruby if (k+v)%2 else blue
            if v in(0,2):
                R=128
                for a in(0,90,180,270):
                    x,y=cx+np.cos(np.radians(a))*62,cy+np.sin(np.radians(a))*62; d.ellipse([x-78,y-78,x+78,y+78],fill=lead)
                for a in(0,90,180,270):
                    x,y=cx+np.cos(np.radians(a))*62,cy+np.sin(np.radians(a))*62; d.ellipse([x-72,y-72,x+72,y+72],fill=jig(pick(gold)))
                    d.ellipse([x-62,y-62,x+62,y+62],fill=jig(pick(bg)),outline=lead,width=3)
                for a in range(0,360,30):
                    r1=100; x,y=cx+np.cos(np.radians(a))*r1,cy+np.sin(np.radians(a))*r1; d.ellipse([x-13,y-13,x+13,y+13],fill=jig(pick(gold+wht+grn)),outline=lead,width=3)
                d.ellipse([cx-66,cy-66,cx+66,cy+66],fill=jig(pick(alt)),outline=lead,width=5)
            else:  # canopied figure panel (band window)
                d.rectangle([46,cy-168,w-46,cy+168],fill=jig(pick(bg)),outline=lead,width=5)
                for yy in range(int(cy-168),int(cy+168),42):
                    for xx in range(46,w-46,42): d.rectangle([xx,yy,xx+42,yy+42],fill=jig(pick(bg)),outline=lead,width=2)
                d.polygon([(60,cy-90),(cx,cy-160),(w-60,cy-90),(w-60,cy-64),(cx,cy-126),(60,cy-64)],fill=jig(pick(gold)),outline=lead,width=4)
                for sx in(56,w-76): d.rectangle([sx,cy-80,sx+20,cy+160],fill=jig(pick(wht)),outline=lead,width=3)
            # draped standing figure, seen only as leaded colour
            s=1.0 if v in(1,3) else .52; by=cy+(150 if v in(1,3) else 58); H=230*s; rb=jig(pick(alt+grn)); mt=jig(pick(gold+pur+wht))
            d.polygon([(cx-52*s,by),(cx-44*s,by-H*.62),(cx-20*s,by-H*.76),(cx+20*s,by-H*.76),(cx+44*s,by-H*.62),(cx+52*s,by)],fill=rb,outline=lead,width=3)
            d.polygon([(cx-46*s,by-H*.2),(cx-42*s,by-H*.62),(cx-14*s,by-H*.76),(cx+36*s,by-H*.28),(cx+16*s,by-H*.05)],fill=mt,outline=lead,width=3)
            for q in range(4): d.line([(cx-30*s+q*20*s,by),(cx-20*s+q*13*s,by-H*.45)],fill=lead,width=2)
            hy=by-H*.88; d.ellipse([cx-29*s,hy-29*s,cx+29*s,hy+29*s],fill=jig(pick(gold)),outline=lead,width=3); d.ellipse([cx-15*s,hy-18*s,cx+15*s,hy+18*s],fill=(232,206,176),outline=lead,width=2)
        for x0,x1 in((0,38),(w-38,w)):
            for y in range(0,h,38):
                col=pick([ruby,blue,gold][((y//38)+v)%3]); d.rectangle([x0,y,x1,y+38],fill=jig(col),outline=lead,width=4)
        a=np.asarray(im)/255.; g=nd.zoom(n01(noise(512,1.7,3,120,seed=v+5)),(h/512,w/512),order=1)[:h,:w]; a=a*(.72+.5*g)[...,None]
        sheet.paste(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)),(v*w,0))
    save('glass',np.asarray(sheet),86)

def leaves(n=512):
    im=Image.new('RGBA',(n,n),(48,70,26,0)); d=ImageDraw.Draw(im); r=np.random.default_rng(4)
    for i in range(420):
        a=r.random()*6.283; R=(r.random()**.6)*n*.43; x,y=n/2+np.cos(a)*R,n/2+np.sin(a)*R; L=r.uniform(13,25); t=r.random()*6.283; f=.55+.6*i/420
        c=(int(70*f+r.normal(0,8)),int(104*f+r.normal(0,8)),int(36*f),255); u=np.array([np.cos(t),np.sin(t)])*L; v=np.array([-u[1],u[0]])*.42
        d.polygon([tuple(np.array([x,y])+q) for q in(-u,-u*.3+v,u*.4+v*.8,u,u*.4-v*.8,-u*.3-v)],fill=c)
    im.save(f'{OUT}/leaves.webp',quality=85,method=6); print('leaves',os.path.getsize(f'{OUT}/leaves.webp')//1024)
def noisetex(n=512): save('noise',np.dstack([n01(noise(n,2.2,1,80)),n01(noise(n,1.6,4,200)),n01(noise(n,2.8,1,20))]),92)
def painted(n=64): pass
ashlar(); rubble(); grass(); lead(); timber(); tiles(); glass(); leaves(); noisetex()
