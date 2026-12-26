# Browsertest: python3 -m http.server 8124 -d www, dann dieses Skript
import json,sys
from playwright.sync_api import sync_playwright
W="await new Promise(r=>setTimeout(r,700));"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def neu():
        c=b.new_context(viewport={'width':820,'height':1180},accept_downloads=True);g=c.new_page();g.er=[]
        g.on('pageerror',lambda e:g.er.append(str(e)));g.goto('http://localhost:8124/index.html');g.wait_for_timeout(1800);return g
    g=neu()
    g.locator('.vs').nth(1).locator('sup').first.click();g.locator('#noteTA').fill('Meine <b>Notiz</b>');g.locator('[data-act=savenote]').click();g.wait_for_timeout(600)
    g.evaluate("AppBruecke.setNote('43-3-16',{color:'g'})");g.wait_for_timeout(500)
    g.evaluate("localStorage.clear()");g.reload();g.wait_for_timeout(1800)
    n=g.evaluate("AppBruecke.holen()");assert set(n)=={'1-1-2','43-3-16'},n;print('ok: Browserspeicher geleert, Notizen noch da')
    g.evaluate("AppBruecke.setNote('43-3-16',{color:''})");g.wait_for_timeout(500);g.reload();g.wait_for_timeout(1800)
    assert set(g.evaluate("AppBruecke.holen()"))=={'1-1-2'};print('ok: Gelöschtes bleibt gelöscht')
    g.locator('.tabs button').nth(4).click();g.screenshot(path='/home/claude/shots/info.png')
    with g.expect_download() as d:g.locator('[data-app=sichern]').click()
    f='/tmp/sicherung.json';d.value.save_as(f);print('ok: Sicherung',d.value.suggested_filename)
    h=neu();h.evaluate("AppBruecke.setNote('1-1-1',{color:'y'})");h.locator('.tabs button').nth(4).click()
    def lade(pf):
        with h.expect_file_chooser() as c:h.locator('[data-app=wiederherstellen]').click()
        c.value.set_files(pf);h.wait_for_timeout(600);return h.locator('.toast').last.inner_text()
    print(lade(f));assert set(h.evaluate("AppBruecke.holen()"))=={'1-1-1','1-1-2'}
    print(lade(f))
    open('/tmp/x.json','w').write('{"a":1}');print(lade('/tmp/x.json'))
    json.dump({'art':'jhwh-das-wort-notizen','notizen':{'99-1-1':{'color':'y'},'1-1-3':{'color':'"><img src=x>','note':'x'}}},open('/tmp/y.json','w'));print(lade('/tmp/y.json'))
    assert h.evaluate("AppBruecke.holen()['1-1-3'].color")=='';assert '99-1-1' not in h.evaluate("AppBruecke.holen()")
    # beschädigte Hauptdatei: Kopie muss einspringen
    h.reload();h.wait_for_timeout(1800);assert len(h.evaluate("AppBruecke.holen()"))==3
    h.evaluate("""async()=>{const db=await new Promise(r=>{const q=indexedDB.open('Disc');q.onsuccess=()=>r(q.result)});
      const s=db.transaction('FileStorage','readwrite').objectStore('FileStorage');
      const ks=await new Promise(r=>{const q=s.getAll();q.onsuccess=()=>r(q.result)});const x=ks.find(k=>k.path.endsWith('/notizen.json'));x.content='{kaputt';s.put(x);localStorage.clear();await new Promise(r=>setTimeout(r,300))}""")
    h.reload();h.wait_for_timeout(1800);assert len(h.evaluate("AppBruecke.holen()"))==3;print('ok: beschädigte Datei überstanden')
    print('Fehler:',g.er,h.er);b.close()
