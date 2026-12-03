import base64,os
d=os.path.dirname(os.path.abspath(__file__))
src=os.path.join(d,'src')
def b64(f): return 'data:image/jpeg;base64,'+base64.b64encode(open(os.path.join(d,f),'rb').read()).decode()
js='\n'.join(open(os.path.join(src,f)).read() for f in ['templates.js','core.js','forms.js','taalam.js','export.js','docx.js','app.js','import.js','sources.js','reports.js','voice.js','extras.js','users.js','audit.js','tips.js','main.js'])
import time
ver=time.strftime('%Y%m%d%H%M%S')
s=open(os.path.join(src,'shell.html')).read().replace('__APP_VERSION__',ver)
open(os.path.join(d,'version.json'),'w').write('{"v":"'+ver+'"}')
s=s.replace('__LOGO_RIGHT__',b64('logo_taalam.jpg')).replace('__LOGO_LEFT__',b64('logo_ibn.jpg')).replace('__JS__',js)

open(os.path.join(d,'index.html'),'w').write(s)
print(len(s))
