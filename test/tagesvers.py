# Browsertest: python3 -m http.server 8124 -d www, dann dieses Skript
import json,datetime
from playwright.sync_api import sync_playwright
V=json.load(open('ios/App/TagesversWidget/tagesverse.json'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=b.new_context(viewport={'width':393,'height':852},permissions=['notifications','clipboard-read','clipboard-write'],timezone_id='Europe/Zurich',locale='de-CH')
    g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)))
    g.add_init_script("navigator.share=async d=>{window.geteilt=d}")
    g.goto('http://localhost:8124/index.html');g.wait_for_timeout(2000)
    heute=g.evaluate("[new Date().getFullYear(),new Date().getMonth()+1,new Date().getDate()]")
    tag=(datetime.date(*heute)-datetime.date(1970,1,1)).days
    assert g.locator('#reader .tv-start').count()==1;g.screenshot(path='/home/claude/shots/start.png')
    g.locator('[data-nav="1"]').first.click();g.wait_for_timeout(300);assert g.locator('.tv-start').count()==0
    g.evaluate("AppBruecke.oeffnen(1,1,0)");g.wait_for_timeout(300);assert g.locator('.tv-start').count()==1
    g.locator('[data-app=tv-zu]').click();g.wait_for_timeout(400);assert g.locator('.tv-start').count()==0
    g.reload();g.wait_for_timeout(2000);assert g.locator('.tv-start').count()==0;print('ok: Startkarte zeigen, schliessen, bleibt zu')
    g.clock.install() if False else None
    g.locator('.tabs button').nth(4).click()
    assert g.locator('.tv-ref').inner_text()==V[tag%len(V)]['ref'];print('ok: Vers',V[tag%len(V)]['ref'])
    g.locator('.tagesvers [data-app=teilen]').click();g.wait_for_timeout(300);print('geteilt:',g.evaluate('geteilt.text'))
    g.locator('[data-app=erinnerung]').click();g.wait_for_timeout(1200)
    n=g.evaluate("AppTagesvers.geplant()");print('geplant:',len(n),n[0]['title'],n[0]['schedule'])
    assert len(n) in(59,60) and len({x['id'] for x in n})==len(n)
    g.locator('#erZeit').fill('21:15');g.wait_for_timeout(1200);n=g.evaluate("AppTagesvers.geplant()");assert len(n) in(59,60);print('neu:',n[0]['schedule'],n[-1]['schedule'])
    g.screenshot(path='/home/claude/shots/tv.png')
    g.reload();g.wait_for_timeout(2000);assert g.locator('#erZeit').input_value()=='21:15';print('ok: Zeit bleibt nach Neustart')
    g.locator('.tabs button').nth(4).click();g.locator('[data-app=erinnerung]').click();g.wait_for_timeout(800);assert not g.evaluate("AppTagesvers.geplant()");print('ok: ausgeschaltet')
    g.locator('.tagesvers [data-goto]').click();g.wait_for_timeout(500);print(g.locator('#bookBtn').inner_text())
    g.locator('.vs').nth(1).locator('sup').first.click();g.wait_for_timeout(300);g.locator('#sheet [data-app=teilen]').click();g.wait_for_timeout(300);print('geteilt:',g.evaluate('geteilt.text'));g.screenshot(path='/home/claude/shots/tvs.png')
    print('Fehler:',er);b.close()
