# Uygulamayı sanal telefonda gerçekten açıp gezer; ekran görüntülerini ve hata kayıtlarını sonuc/ klasörüne koyar.
import subprocess as sp, time, re, os, json, html
import xml.etree.ElementTree as ET
os.makedirs('sonuc', exist_ok=True); PK = 'com.raintigerstudio.guzelisim'; log = open('sonuc/gunluk.txt', 'w'); gec = []; kal = []
def sh(*a, t=60):
    try: r = sp.run(['adb', 'shell', *a], capture_output=True, text=True, timeout=t); return r.stdout + r.stderr
    except Exception as e: return 'HATA ' + str(e)
def yaz(*a): print(*a, flush=True); print(*a, file=log, flush=True)
def K(ad, kosul, ek=''): (gec if kosul else kal).append(ad); yaz(('  OK   ' if kosul else '  KALDI ') + ad, ek if not kosul else '')
n = 0
def cek(ad):
    global n; n += 1
    open(f'sonuc/{n:02d}-{ad}.png', 'wb').write(sp.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout); yaz('ekran', n, ad)
def agac():
    for _ in range(5):
        sh('uiautomator', 'dump', '/sdcard/u.xml'); x = sp.run(['adb', 'exec-out', 'cat', '/sdcard/u.xml'], capture_output=True, text=True).stdout
        try: return ET.fromstring(x)
        except Exception: time.sleep(2)
    return ET.fromstring('<a/>')
ad = lambda x: x.get('text') or x.get('content-desc') or ''
def metinler(a=None):
    a = a or agac(); L = [ad(x) for x in a.iter('node') if ad(x)]
    if any("isn't responding" in m for m in L):   # sanal telefonun kendi takılması (Pixel Launcher): pencereyi kapat
        for x in a.iter('node'):
            if ad(x) == 'Wait': tikla(x); break
        time.sleep(6); return [ad(x) for x in agac().iter('node') if ad(x)]
    return L
def var(yazi, sure=1):
    son = time.time() + sure
    while True:
        if any(yazi in m for m in metinler()): return True
        if time.time() > son: return False
        time.sleep(1)
def tikla(x):
    a = list(map(int, re.findall(r'-?\d+', x.get('bounds')))); sh('input', 'tap', str((a[0] + a[2]) // 2), str((a[1] + a[3]) // 2)); time.sleep(2)
def bas(yazi, tam=False, son=False, sinif=None, kaydir_=0):
    for d in range(kaydir_ + 1):
        L = [x for x in agac().iter('node') if (yazi == ad(x) if tam else yazi in ad(x)) and (not sinif or sinif in x.get('class', '')) and x.get('bounds') != '[0,0][0,0]' and not re.search(r'\]\[\d+,(\d+)\]', x.get('bounds')).group(1) == '0']
        if L: tikla(L[-1] if son else L[0]); return True
        if d < kaydir_: kaydir(1000)
    yaz('  BULUNAMADI', yazi, metinler()[:30]); return False
W, H = 1080, 2400
def kaydir(y=900): sh('input', 'swipe', str(W // 2), str(int(H * .7)), str(W // 2), str(max(int(H * .7) - y, 100)), '300'); time.sleep(1.2)
def geri(): sh('input', 'keyevent', 'BACK'); time.sleep(2)
def onde():
    m = re.search(r'topResumedActivity=ActivityRecord\{\S+ \S+ (\S+)', sh('dumpsys', 'activity', 'activities')); return m.group(1) if m else '?'
def ag(acik):
    for k in ('wifi', 'data'): sh('svc', k, 'enable' if acik else 'disable')
def baslat():
    c = sh('am', 'start', '-W', '-n', PK + '/.MainActivity'); yaz('  başlat:', ' '.join(c.split())[-160:]); return c
sp.run(['adb', 'root'], capture_output=True); time.sleep(4); sp.run(['adb', 'wait-for-device'])
sh('settings', 'put', 'global', 'hide_error_dialogs', '1'); time.sleep(45); metinler(); yaz('açılışta ekranda', metinler()[:6])

SITE = 'https://barankaplan35.github.io/ilan/indir/'
import urllib.request, hashlib
yayin = urllib.request.urlopen(SITE + 'guzel-isim.apk').read(); yaz('yayındaki dosya', len(yayin), hashlib.sha256(yayin).hexdigest()); yaz(urllib.request.urlopen(SITE + 'surum.json').read().decode())
open('t.cmd', 'w').write('_ --disable-fre --no-default-browser-check --no-first-run'); sp.run(['adb', 'push', 't.cmd', '/data/local/tmp/chrome-command-line'], capture_output=True); sh('am', 'set-debug-app', '--persistent', 'com.android.chrome')
yaz('1 ESKİ SÜRÜM (2.0) KURULU'); yaz(sp.run(['adb', 'install', 'eski.apk'], capture_output=True, text=True).stdout.strip()); sh('logcat', '-c'); baslat(); time.sleep(9)
if not bas('Allow', True): bas('İzin ver')
for _ in range(4):   # sanal telefonun ana ekranı bazen öne geçiyor
    if PK in onde() and var('Seni tanıyalım', 12): break
    yaz('  önde değil, yeniden', onde()); baslat(); time.sleep(6)
var('Seni tanıyalım', 20); bas('Kadın', True); bas('Devam et'); bas('Devam et'); bas('İlçe', True, True); time.sleep(1); bas('Buca', True) or (kaydir(900), bas('Buca', True)); bas('Devam et'); [kaydir(1100) for _ in range(6)]; bas('ilanı göster', son=True) or bas('İlanları göster', son=True)
K('2.0 kuruldu, liste açık', var('uygun ilan', 20)); K('güncelleme kartı', var('Yeni sürüm hazır (2.1)', 10), metinler()[:14]); cek('guncelleme-karti')
yaz('2 KARTA DOKUN'); bas('Yeni sürüm hazır'); time.sleep(8); yaz('  önde', onde()); cek('karttan-sonra'); K('karta dokununca tarayıcı açıldı', 'chrome' in onde().lower() or 'download' in onde().lower() or 'browser' in onde().lower(), onde())
for _ in range(14):
    m = metinler(); yaz('  ekranda', m[:8])
    for t in ('Download anyway', 'No thanks', 'Download again', 'Keep', 'Accept & continue', 'Use without an account'):
        if t in m: bas(t, True); break
    time.sleep(4); d = sh('ls', '-la', '/sdcard/Download/')
    if re.search(r' guzel-isim[^ ]*[.]apk', d) and 'pending' not in d: break
cek('indirme'); d = sh('ls', '/sdcard/Download/'); yaz('  inen', d.strip())
f = next((x.strip() for x in d.split('\n') if x.strip().endswith('.apk')), None)
if f:
    o = sh('sha256sum', "'/sdcard/Download/" + f + "'").split()[0]; K('inen dosya yayındakiyle aynı', o == hashlib.sha256(yayin).hexdigest(), o)
    if bas('Open', True): time.sleep(5); cek('kurma-ekrani'); yaz('  önde', onde(), metinler()[:10])
else: K('dosya indi', False, d)
yaz('3 ÜSTÜNE KUR'); open('y.apk', 'wb').write(yayin); y = sp.run(['adb', 'install', '-r', 'y.apk'], capture_output=True, text=True); yaz(y.stdout.strip(), y.stderr.strip()[:200]); K('yayındaki 2.1 üstüne kuruldu', 'Success' in y.stdout)
baslat(); time.sleep(8); K('bilgiler duruyor', var('uygun ilan', 20) and not var('Seni tanıyalım'), metinler()[:8]); K('güncelleme kartı artık yok', not var('Yeni sürüm hazır', 3)); cek('yeni-surum')
yaz('4 BİLDİRİM KAPALIYKEN'); sh('pm', 'revoke', PK, 'android.permission.POST_NOTIFICATIONS'); time.sleep(2)
for k in range(2): sh('am', 'force-stop', PK); baslat(); time.sleep(6); yaz('  soruyor', bas('Don’t allow', True))
sh('am', 'force-stop', PK); baslat(); time.sleep(7); K('iki kez hayır diyene bir daha sormaz', PK in onde() and not var('Don’t allow'), onde()); bas('Profil', True, True); time.sleep(1)
for _ in range(4):
    if var('Bildirimleri aç'): break
    kaydir(1000)
K('profilde “Bildirimleri aç” var', var('Bildirimleri aç'), metinler()[:30]); kaydir(500); cek('bildirim-kapali'); bas('Bildirimleri aç', True); time.sleep(4); K('telefonun bildirim ayarı açıldı', 'settings' in onde().lower(), onde()); cek('bildirim-ayari')
sh('pm', 'grant', PK, 'android.permission.POST_NOTIFICATIONS'); geri(); time.sleep(3); baslat(); time.sleep(4); K('izin verilince düğme kalkar', not var('Bildirimleri aç'), metinler()[:20]); cek('bildirim-acik')
yaz('5 PROFİLDEN YAKIN EKLE'); sh('am', 'force-stop', PK); baslat(); time.sleep(6); bas('Profil', True, True); time.sleep(1)
for _ in range(4):
    if var('Yakınım için ekle'): break
    kaydir(900)
kaydir(500); K('yakın ekleme düğmesi', bas('Yakınım için ekle', True)); time.sleep(3); cek('yakin'); K('yakın kurulumu açıldı', var('Yakının için ara', 5), metinler()[:8]); geri(); time.sleep(2); K('geri: uygulamada kalır', PK in onde(), onde()); cek('yakindan-geri')
L = sh('logcat', '-d', t=120); K('çökme yok', not re.search(r'FATAL EXCEPTION[\s\S]{0,300}' + re.escape(PK), L))
yaz(f'\nGEÇEN {len(gec)}  KALAN {len(kal)}', kal)
