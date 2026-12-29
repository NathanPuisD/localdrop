import asyncio,sys,base64,subprocess
from playwright.async_api import async_playwright
async def go(w,h,a,b,out,dark):
    async with async_playwright() as p:
        br=await p.chromium.launch(); g=await br.new_page(); await g.goto('about:blank')
        f=base64.b64encode(open('/tmp/food.png','rb').read()).decode(); await g.add_script_tag(content=open('/home/claude/localdrop/ouverture.js').read())
        await g.evaluate("""async([w,h,f,dark])=>{const mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};window.c=mk();window.o=mk();window.x=o.getContext('2d',{alpha:false});const i=new Image();i.src='data:image/png;base64,'+f;await i.decode();const d=Ouverture.scene(c.getContext('2d',{alpha:false}),{food:i,dark});
          window.shot=(t,n)=>{for(let k=0;k<n;k++){d(t+(k/n-.5)*.26,w,h);x.globalAlpha=1/(k+1);x.drawImage(c,0,0)}return o.toDataURL('image/jpeg',.97)}}""",[w,h,f,dark])
        ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate','60','-c:v','mjpeg','-i','-','-vf','scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p','-c:v','libx264','-crf','14','-preset','medium','-threads','2','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out+'.tmp.mp4'],stdin=subprocess.PIPE)
        last=None
        for i in range(a,b):
            t=1.5+i*.5
            if t<=82 or last is None: last=base64.b64decode((await g.evaluate("([t,n])=>shot(t,n)",[t,8 if t<80 else 1])).split(',')[1])
            ff.stdin.write(last)
        ff.stdin.close(); assert ff.wait()==0; subprocess.run(['mv',out+'.tmp.mp4',out+'.mp4']); print(out,'fini',flush=True)
w,h,a,b=map(int,sys.argv[1:5]); asyncio.run(go(w,h,a,b,sys.argv[5],len(sys.argv)>6))
