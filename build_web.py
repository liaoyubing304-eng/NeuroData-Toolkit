from pathlib import Path
from base64 import b64encode
nm=Path(__file__).resolve().parent/'node_modules'
def read(p):return p.read_text(encoding='utf-8-sig')
w=Path(__file__).resolve().parent/'web'
s=read(w/'page.html')
for tag,fn in [('PDF','pdf.min.mjs'),('WORKER','pdf.worker.min.mjs')]:
 s=s.replace('@@'+tag+'@@',b64encode((nm/'pdfjs-dist/legacy/build'/fn).read_bytes()).decode())
lic=read(nm/'pdfjs-dist/LICENSE')+'\n'+read(nm/'jszip/LICENSE.markdown')+'\n'+read(nm/'pako/LICENSE')
s=s.replace('<script id=pdfmain','<script id=licenses type=text/plain>PDF.js 5.6.205 / Mozilla Foundation\n'+lic+'</script><script id=pdfmain')
js=read(nm/'jszip/dist/jszip.min.js')+'\n;\n'+'\n;\n'.join(read(w/(m+'.js')) for m in ['notes','labs','xlsx','io','model','app'])
s=s.replace('@@JS@@',js.replace('</script','<\\/script'))
(w/'NeuroData.html').write_text(s,encoding='utf8')

