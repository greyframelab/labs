# Ejecutar desde out-of-true/: python3 tools/off.py
import sys,base64,subprocess,threading,http.server,functools
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'));pg=b.new_page();pg.on('console',lambda m:print('C',m.text));pg.on('pageerror',lambda e:print('E',e))
    pg.goto('http://127.0.0.1:8123/tools/off.html')
    for sd in map(int,sys.argv[2:]):
        r=pg.evaluate(f'render({sys.argv[1]},{sd})')
        open('/tmp/a.pcm','wb').write(base64.b64decode(r['pcm']))
        subprocess.run(f'ffmpeg -y -v error -f s16le -ar 44100 -ac 2 -i /tmp/a.pcm /tmp/n{sd}.wav',shell=True)
        for s in r['secs']:print(s)
        print(r['hs'],'fold',r['fold']);print('\n'.join(r['k'][3:9]))
        print(subprocess.run(f"ffmpeg -hide_banner -i /tmp/n{sd}.wav -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E 'I:|LRA:|Peak:'",shell=True,capture_output=True,text=True).stdout)
