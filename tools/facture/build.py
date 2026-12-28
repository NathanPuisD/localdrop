import json,base64
from subprocess import check_output as co
b=lambda f:base64.b64encode(open(f,'rb').read()).decode()
m=json.load(open('m.json')); F={k:{'w':v['w'],'a':v['a'],'e':v['d'],'bb':v['bb'],'d':b(k+'.ttf')} for k,v in m.items()}
s=open('facture.src.js').read(); s=s.replace('@FONTS@',json.dumps(F,separators=(',',':')))
for a,f in (('L','l'),('C','c')):
    w,h=co(['identify','-format','%w %h',f+'.jpg']).decode().split(); s=s.replace(f'@{a}W@',w).replace(f'@{a}H@',h)
s=s.replace('@LOGO@',b('l.jpg')).replace('@CRT@',b('c.jpg')); s=s.replace('am2(net)','eur(net)').replace("  const am2 = eur;\n",''); open('../../facture.js','w').write(s); print(len(s))
