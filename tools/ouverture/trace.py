import sys; sys.path.insert(0,'/tmp')
import numpy as np,cv2,json,potrace,pickle,math
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
from fig import P as Pt,line,yy,xx,rl  # repère : 1 unité = 2 px de l'image, origine (150,1900) de l'image des paniers
import fig
im=Image.open('/mnt/user-data/uploads/be87cef9-image.png').convert('RGBA'); c=np.array(im.crop((150,1900,2850,4200))).astype(int)
up=lambda m:cv2.resize(m.astype(np.uint8),(2700,2300),interpolation=cv2.INTER_NEAREST)>0
r,g,b,a=[c[...,i] for i in range(4)]
green=(a>128)&(r<60)&(g>30)&(g<90)&(b>25)&(b<85); orange=(a>128)&(abs(r-229)<30)&(abs(g-103)<30)&(abs(b-54)<34)
Y,X=np.mgrid[0:2300,0:2700]/2.0
LN=fig.y0+(X-fig.x0)*(fig.y1-fig.y0)/(fig.x1-fig.x0); RL=fig.rim_l[1]+(X-fig.rim_l[0])*(fig.rim_r[1]-fig.rim_l[1])/(fig.rim_r[0]-fig.rim_l[0])
green&=Y>RL-12
legs=green&((Y>LN-1)|((X<fig.xl)&(Y>fig.yl)))
def comps(m,k):
    n,l,s,_=cv2.connectedComponentsWithStats(m.astype(np.uint8)); J=sorted(range(1,n),key=lambda i:-s[i][4])[:k]; return [(l==j,s[j]) for j in J]
lg=sorted(comps(legs,2),key=lambda q:q[1][0]); body=comps(green&~legs,1)[0][0]
O=comps(orange,3); print('orange',[list(map(int,q[1])) for q in O]); rim=O[0][0]; L1,L2=[q[0] for q in O[1:]]
from scipy.ndimage import gaussian_filter1d as gf
def trace(m,sc=.5,ox=0,oy=0):
    """Contour suivi au pixel, lissé, puis courbe continue : aucune facette, même en 4K"""
    m=np.pad(m,12).astype(np.uint8); d=''
    cs,_=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    for c0 in cs:
        c0=c0[:,0].astype(float)
        if len(c0)<160: continue
        q=np.vstack([c0,c0[:1]]); L=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; n=int(L[-1]); u=np.linspace(0,L[-1],n,endpoint=False); p=np.stack([np.interp(u,L,q[:,k]) for k in(0,1)],1)
        f=np.stack([gf(p[:,k],9,mode='wrap') for k in(0,1)],1); f+=f-np.stack([gf(f[:,k],9,mode='wrap') for k in(0,1)],1)  # lissage qui ne rétrécit pas
        t=np.roll(f,-6,0)-np.roll(f,6,0); a=np.unwrap(np.arctan2(t[:,1],t[:,0])); k=np.abs(gf(np.gradient(a),5,mode='wrap'))
        step=np.clip(.30/np.maximum(k,1e-5),5,44); I=[0]
        while I[-1]+step[I[-1]]<n-4: I.append(int(I[-1]+min(step[I[-1]],step[min(n-1,int(I[-1]+step[I[-1]]))]*1.6)))
        P_=[( (f[i,0]-12+.5)*sc+ox,(f[i,1]-12+.5)*sc+oy) for i in I]; T_=[t[i]/12*sc for i in I]; N=len(I)
        F=lambda x,y:f"{x:.1f} {y:.1f}".replace('.0 ',' ').removesuffix('.0')
        d+='M'+F(*P_[0])
        for a_ in range(N):
            b_=(a_+1)%N; h=((I[b_]-I[a_])%n)/3
            d+='C'+F(P_[a_][0]+T_[a_][0]*h,P_[a_][1]+T_[a_][1]*h)+' '+F(P_[b_][0]-T_[b_][0]*h,P_[b_][1]-T_[b_][1]*h)+' '+F(*P_[b_])
        d+='z'
    return d
D={}
HB,HF=fig.HB,fig.HF
def leg(m,h):
    q=m.astype(np.uint8).copy(); mid=[]
    for dy in (14,34):
        xs=np.where(m[int((h[1]+dy)*2)]&(abs(X[0]-h[0])<110))[0]/2; mid.append((xs.mean(),h[1]+dy,(xs.max()-xs.min())/2))
    vx,vy=mid[0][0]-mid[1][0],mid[0][1]-mid[1][1]; L=math.hypot(vx,vy); vx/=L; vy/=L; r=mid[0][2]*abs(vy); print('hanche',vx,vy,r)
    a_,b_=mid[0],(mid[0][0]+vx*34,mid[0][1]+vy*34); cv2.line(q,(int(a_[0]*2),int(a_[1]*2)),(int(b_[0]*2),int(b_[1]*2)),1,int(r*4)); 
    # ce qui dépasse de la hanche, en haut, est retiré
    q[(Y<h[1]+12)&(np.abs(X-h[0])<125)&(np.abs((X-a_[0])*vy-(Y-a_[1])*vx)>r+.5)]=0
    return comps(q>0,1)[0][0]
D['back'],D['front']=trace(leg(lg[0][0],HB)),trace(leg(lg[1][0],HF))
D['body']=trace(body|(up(np.zeros(1) if 0 else fig.rim)&0>0)); D['rim']=trace(rim); D['l1']=trace(L1); D['l2']=trace(L2)
# nourriture : ce qui dépasse au-dessus du bord
f=c.copy(); food=(a>8)&(Y<RL-34)&(X>fig.rim_l[0]-110)
q=cv2.dilate((L1|L2).astype(np.uint8),np.ones((15,15)))>0; food&=~q
f[~food]=0; f[rim]=[229,103,54,255]*np.array(1); al=np.where(food,a,0)
F=np.dstack([c[...,:3],al]).astype(np.uint8); F[rim,3]=0

for cx in range(F.shape[1]):
    q_=np.where(F[:,cx,3]>200)[0]
    rt=np.where(rim[:,cx+0])[0]
    if len(q_) and len(rt) and q_[-1]>rt[0]-9: e=q_[-1]-2; F[e:e+46,cx]=F[e,cx]
al=F[...,3]; ys,xs=np.where(al>8); bx=(xs.min()-4,ys.min()-4,xs.max()+5,ys.max()+5); print('food',bx)
Im=Image.fromarray(F).crop(tuple(map(int,bx))); Im.save('/tmp/food.png'); D['fb']=[round(v/2,1) for v in bx]
D['hb'],D['hf']=[round(float(v),1) for v in HB],[round(float(v),1) for v in HF]
# lettres, dans le repère du logo complet (px/2)
im=np.array(Image.open('/mnt/user-data/uploads/a136b6e6-image.png').convert('RGBA')).astype(int); r,g,b,a=[im[...,i] for i in range(4)]
G=(a>128)&(r<70)&(g<100)&(b<95); G[:,:2800]=0
T=sorted(comps(G,8),key=lambda q:(q[1][1]>2700,q[1][0])); K=['h','o','p','v','d','u','r','ab']; S=[]
E=[]
for m,s in T:
    x,y,w,h=map(int,s[:4]); S.append((x,y,w,h,m[y-2:y+h+2,x-2:x+w+2]))
print([(q[0]//2,q[1]//2) for q in S])
names={}
for x,y,w,h,m in S:
    E.append(dict(x=x/2,y=y/2,w=w/2,h=h/2,d=trace(m,ox=x/2-1,oy=y/2-1)))
D['let']=E
print({k:len(v) for k,v in D.items() if isinstance(v,str)},[len(e['d']) for e in E]); json.dump(D,open('/tmp/D.json','w'))
