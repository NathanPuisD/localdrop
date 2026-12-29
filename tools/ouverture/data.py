import json,pickle,math,numpy as np
from scipy.interpolate import make_smoothing_spline,CubicSpline
D=json.load(open('/tmp/D.json')); P=pickle.load(open('/tmp/P.pkl','rb')); A=json.load(open('/tmp/fit.json'))
R=math.radians; ang={int(k):v[6:] for k,v in A.items()}
ang[7]=[R(4),R(-4)]; ang[8]=[R(17),R(-16)]; ang[9]=[R(25),R(-20)]; ang[52]=[0,R(3)]
for k in range(66,74): ang[k]=[ang[k][0]*.55,ang[k][1]*.5]
i=np.arange(7,109); M=np.array([list(P[k])+ang[k] for k in i],float)
# 52, au milieu du retournement
M[45,3]=0
end=list(M[-1]); # la fin : le logo exact
k=.3373; fx,fy=506-1440*k,504-1020*k
# repère panier -> logo complet : même dessin, simple décalage
C=(735.,560.)
print('fin mesurée',np.round(end,3))
# décalage panier/logo : bbox (paniers x 210..2765 px) contre (logo 120..)
out={}
lam=[1,.03,.05,.05,.05,.4,.15,.15]
cols=[]
t2=np.arange(7,81,.5)
for c in range(8):
    y=M[:74,c].copy(); sp=make_smoothing_spline(np.arange(7,81.),y,lam=lam[c]); v=sp(t2); cols.append(v); print(c,'écart max',round(float(np.abs(sp(np.arange(7,81.))-y).max()),4))
V=np.array(cols).T
json.dump(dict(t0=7,dt=.5,v=[[round(float(x),d) for x,d in zip(r,(1,1,4,4,4,4,3,3))] for r in V]),open('/tmp/K.json','w'))
