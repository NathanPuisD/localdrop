import cv2,numpy as np
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
S=1950 # hauteur de travail
im=Image.open('/mnt/user-data/uploads/be87cef9-image.png').convert('RGBA'); k=1932/6250
src=np.array(im.crop((150,1900,2850,4200)).resize((1350,1150),Image.LANCZOS)) # 1 px source = 2 px image
def P(x,y): return ((x/k-150)/2,(y/k-1900)/2)
r,g,b,a=[src[...,i].astype(int) for i in range(4)]
green=((a>128)&(r<60)&(g>30)&(g<90)&(b>25)&(b<85))
orange=((a>128)&(abs(r-229)<22)&(abs(g-103)<22)&(abs(b-54)<26))
yy,xx=np.mgrid[0:1150,0:1350]
(x0,y0),(x1,y1)=P(405,1102.5),P(664,1073); line=y0+(xx-x0)*(y1-y0)/(x1-x0)
xl,yl=P(285,1080)
# le vert sous le bord seulement
rim_l,rim_r=P(222,874),P(781,803); rl=rim_l[1]+(xx-rim_l[0])*(rim_r[1]-rim_l[1])/(rim_r[0]-rim_l[0])
green&=(yy>rl-12)
legs=green&((yy>line-1)|((xx<xl)&(yy>yl)))
n,lab,st,ce=cv2.connectedComponentsWithStats(legs.astype(np.uint8)); big=sorted(range(1,n),key=lambda i:-st[i][4])[:2]; big.sort(key=lambda i:st[i][0])
back,front=[lab==i for i in big]; body=green&~legs
n,lab,st,ce=cv2.connectedComponentsWithStats(orange.astype(np.uint8)); L=sorted(range(1,n),key=lambda i:-st[i][4])[:3]; rim=lab==L[0]
HB,HF=P(441,1098),P(574,1083)
if __name__=='__main__':
    o=np.full((1150,1350,3),255,np.uint8); o[body]=(17,59,50); o[rim]=(229,103,54); o[back]=(200,0,0); o[front]=(0,0,200)
    for h in (HB,HF): cv2.circle(o,(int(h[0]),int(h[1])),8,(255,255,0),-1)
    Image.fromarray(o).save('/tmp/figsrc.png'); print([m.sum() for m in (body,rim,back,front)],HB,HF)
