import base64,threading,http.server,functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='firma'));threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=b.new_page();g.on('pageerror',lambda e:print('E',e));g.goto(f'http://127.0.0.1:{sv.server_port}/f.html');g.evaluate("Promise.all([300,400,600,700].map(w=>document.fonts.load(w+' 40px \"JetBrains Mono\"')))")
    for f in range(330):open(f'fr/{1485+f:05d}.jpg','wb').write(base64.b64decode(g.evaluate(f'R({f})').split(',')[1]))
    b.close()
