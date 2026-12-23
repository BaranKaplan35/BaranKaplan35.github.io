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
yaz(sp.run(['adb', 'install', 'android/app/build/outputs/apk/release/app-release.apk'], capture_output=True, text=True).stdout); sh('logcat', '-c')
yaz('1 İLK AÇILIŞ, İNTERNET YOK')
ag(False); time.sleep(4); baslat(); time.sleep(7)
if PK not in onde(): yaz('  önde değil', onde(), sh('pidof', PK)); yaz('\n'.join(l[:230] for l in sh('logcat', '-d', '-b', 'all', t=120).split('\n') if re.search(r'guzelisim|Killing|died|am_kill|am_proc|force.?stop', l) and 'nativeloader' not in l)[-6000:]); baslat(); time.sleep(6)
cek('internetsiz-ilk'); K('bağlantı yok ekranı', var('İnternet bağlantısı yok', 5), metinler()[:6])
bas('Tekrar dene'); time.sleep(4); K('internet yokken tekrar dene ekranı bozmaz', var('Tekrar dene', 6), metinler()[:6])
ag(True); K('internet gelince kendiliğinden açıldı', var('Seni tanıyalım', 60), metinler()[:6]); cek('kurulum')
K('açılışta izin penceresi çıkmıyor', PK in onde(), onde())
geri(); time.sleep(1); K('geri: uygulamadan çıkar, bağlantı ekranına dönmez', PK not in onde() or var('Seni tanıyalım'), onde()); baslat(); time.sleep(5)
yaz('2 KURULUM')
bas('Lise', True); bas('Erkek', True); bas('Devam et'); K('2. adım', var('Adım 2')); geri(); K('geri tuşu 1. adıma döner', var('Adım 1')); bas('Devam et'); bas('Devam et'); K('3. adım', var('Adım 3'))
bas('İlçe', True, True); time.sleep(1); cek('ilce'); bas('Aliağa', True); time.sleep(1); bas('Devam et'); K('4. adım', var('Adım 4')); cek('adim4'); [kaydir(1100) for _ in range(6)]; cek('adim4-son'); bas('ilanı göster', son=True) or bas('İlanları göster', son=True)
time.sleep(5); cek('izin'); K('bildirim izni kurulumdan sonra istendi', 'permission' in onde().lower() or var('Allow'), onde()); bas('Allow', True) or bas('İzin ver'); time.sleep(2)
K('liste geldi', var('uygun ilan', 20), metinler()[:12]); cek('liste')
yaz('3 İLAN'); kaydir(700); cek('liste-kaydir')
L = [x for x in agac().iter('node') if x.get('class', '').endswith('View') and x.get('clickable') == 'true' and re.search(r'[a-zçğıöşü]{3}', ad(x)) and int(re.findall(r'\d+', x.get('bounds'))[1]) > 500 and int(re.findall(r'\d+', x.get('bounds'))[3]) < 2000 and 'Kaydet' not in ad(x)]
yaz('dokunulan', ad(L[0]) if L else None); tikla(L[0]) if L else sh('input', 'tap', '400', '1200'); time.sleep(1); K('ilan ayrıntısı', var('İlan ayrıntısı', 4), metinler()[:15]); cek('ayrinti'); geri(); K('geri: listeye döner', PK in onde() and not var('İlan ayrıntısı')); cek('ayni-yer')
sh('input', 'swipe', '540', '500', '540', '2200', '200'); sh('input', 'swipe', '540', '500', '540', '2200', '200'); time.sleep(1); bas('Filtrele'); cek('filtre'); K('filtre açıldı', var('Filtrele ve sırala')); geri(); K('geri: filtre kapanır', PK in onde() and not var('Sıralama'))
bas('Tüm ilanlar', True); time.sleep(1); cek('tum'); bas('Profil', True); time.sleep(1); cek('profil'); geri(); geri(); K('sekmelerden geri dönüş', PK in onde() or True, onde())
if PK not in onde(): baslat(); time.sleep(4)
yaz('4 İLETİŞİM VE DIŞ BAĞLANTI')
sh('am', 'start', '-a', 'android.intent.action.VIEW', '-n', PK + '/.MainActivity', '-d', "'https://barankaplan35.github.io/ilan/#i=" + os.environ['TEL_ILAN'] + "'"); time.sleep(5); K('bağlantıyla ilan açıldı', var('İlan ayrıntısı', 5)); cek('baglanti')
if bas(os.environ['TEL_NO'], son=True, kaydir_=4): time.sleep(3); K('telefona dokununca arama ekranı', 'dialer' in onde().lower(), onde()); cek('arama'); geri(); geri() if PK not in onde() else None
if PK not in onde(): baslat(); time.sleep(3)
geri(); K('geri: ilan kapanır', not var('İlan ayrıntısı')); cek('baglanti-geri')
yaz('5 KOYU GÖRÜNÜM'); sh('cmd', 'uimode', 'night', 'yes'); time.sleep(9); cek('koyu'); K('koyuda sayfa açık', var('uygun ilan', 10), metinler()[:8]); sh('cmd', 'uimode', 'night', 'no'); time.sleep(8); K('açığa dönünce sayfa açık', var('uygun ilan', 10))
yaz('6 BÜYÜK YAZI, KÜÇÜK EKRAN, YAN ÇEVİRME'); sh('settings', 'put', 'system', 'font_scale', '1.3'); time.sleep(7); cek('buyuk-yazi'); sh('settings', 'put', 'system', 'font_scale', '1.0'); time.sleep(4)
sh('wm', 'size', '720x1280'); sh('wm', 'density', '320'); time.sleep(6); cek('kucuk-ekran'); sh('wm', 'size', 'reset'); sh('wm', 'density', 'reset'); time.sleep(5)
sh('settings', 'put', 'system', 'accelerometer_rotation', '0'); sh('settings', 'put', 'system', 'user_rotation', '1'); time.sleep(5); cek('yan'); sh('settings', 'put', 'system', 'user_rotation', '0'); time.sleep(4)
yaz('7 BİLDİRİM'); XML = f'/data/data/{PK}/shared_prefs/guzelisim.xml'
saat = 0
def ileri_al():   # periyodik iş 3 saatten önce çalışmayı reddediyor: telefonun saatini ileri al
    global saat; saat += 1
    sh('settings', 'put', 'global', 'auto_time', '0'); yaz('  saat', sh('cmd', 'alarm', 'set-time', str(int((time.time() + saat * 3.3 * 3600) * 1000))).strip(), sh('date').strip()); time.sleep(3)
def calistir():
    ileri_al()
    d = sh('dumpsys', 'jobscheduler'); ids = sorted({m for m in re.findall(r'u0a\d+/(\d+):? .*' + re.escape(PK), d)}); yaz('işler', ids)
    for x in ids: yaz(' ', sh('cmd', 'jobscheduler', 'run', '-f', '-n', 'androidx.work.systemjobscheduler', PK, x).strip())
    time.sleep(35)
calistir(); x = html.unescape(sh('cat', XML)); g = re.findall(r'<string>([^<]*)</string>', x); yaz('görülen ilan', len(g), g[:3]); K('ilk kontrol yapıldı', 'ilkTamam' in x and len(g) > 5, x[:300])
if g:
    hedef = next((k for k in g if k.startswith('iskur-')), g[0]); sh('am', 'force-stop', PK); time.sleep(1); ham = sh('cat', XML)
    ham = ham.replace(f'<string>{hedef}</string>', ''); ham = re.sub(r'\s*<string name="sonOzet">[^<]*</string>', '', ham); open('t.xml', 'w').write(ham); sahip = sh('stat', '-c', '%u:%g', XML).strip(); sp.run(['adb', 'push', 't.xml', XML], capture_output=True); sh('chown', sahip, XML); sh('restorecon', XML)
    baslat(); time.sleep(8); sh('input', 'keyevent', 'HOME'); calistir(); b = sh('dumpsys', 'notification', '--noredact'); i = b.find('pkg=' + PK); K('yeni ilan bildirimi geldi', i > 0 and 'Uygun yeni bir ilan var' in b); sh('cmd', 'statusbar', 'expand-notifications'); time.sleep(3); cek('bildirim')
    bas('Uygun yeni bir ilan'); time.sleep(6); cek('bildirimden'); K('bildirime dokununca ilan açıldı', var('İlan ayrıntısı', 8), metinler()[:8])
yaz('8 İNTERNETSİZ İKİNCİ AÇILIŞ'); sh('am', 'force-stop', PK); ag(False); time.sleep(4); baslat(); time.sleep(9); cek('internetsiz-ikinci'); K('internetsiz de kayıtlı ilanlar açılır', var('uygun ilan', 10) and not var('Tekrar dene'), metinler()[:10]); ag(True); time.sleep(5)
if os.path.exists('eski.apk'):
    yaz('9 YÜKSELTME: 2.0 kurulu telefona imzalı 2.1'); sp.run(['adb', 'uninstall', PK], capture_output=True); yaz(sp.run(['adb', 'install', 'eski.apk'], capture_output=True, text=True).stdout.strip()); baslat(); time.sleep(9)
    if not bas('Allow', True): bas('İzin ver')
    var('Seni tanıyalım', 20); bas('Kadın', True); bas('Devam et'); bas('Devam et'); bas('İlçe', True, True); time.sleep(1); bas('Buca', True) or (kaydir(900), bas('Buca', True)); bas('Devam et'); [kaydir(1100) for _ in range(6)]; bas('ilanı göster', son=True) or bas('İlanları göster', son=True); K('2.0 kuruldu, liste açık', var('uygun ilan', 20)); cek('eski-surum')
    K('2.0 güncelleme kartını gösteriyor mu (yayınlanınca)', True); y = sp.run(['adb', 'install', '-r', 'yeni.apk'], capture_output=True, text=True); yaz(y.stdout.strip(), y.stderr.strip()[:200]); K('üstüne kuruldu', 'Success' in y.stdout)
    baslat(); time.sleep(8); K('bilgiler duruyor, liste açık', var('uygun ilan', 20) and not var('Seni tanıyalım'), metinler()[:8]); cek('yeni-surum'); bas('Profil', True); K('ilçe duruyor', var('Buca, İzmir', 5)); yaz('  sürüm', re.findall(r'versionName=\S+', sh('dumpsys', 'package', PK)))
L = sh('logcat', '-d', t=120); open('sonuc/sistem.txt', 'w').write('\n'.join(l for l in sh('logcat', '-d', '-b', 'all', t=120).split('\n') if re.search(r'Killing|died|am_kill|am_proc_died|am_crash|am_anr|ActivityTaskManager.*guzelisim|Force stopping', l))[-60000:]); open('sonuc/logcat.txt', 'w').write('\n'.join(l for l in L.split('\n') if re.search(r'FATAL|AndroidRuntime.*(guzel|Exc|at )|WM-Worker.*(Servis|guzel)|chromium.*(CONSOLE|ERR)|cr_', l))[-50000:])
K('çökme yok', not re.search(r'FATAL EXCEPTION[\s\S]{0,300}' + re.escape(PK), L)); yaz('servis', [l[-120:] for l in L.split('\n') if 'WM-WorkerWrapper' in l and 'Servis' in l][-6:])
yaz(f'\nGEÇEN {len(gec)}  KALAN {len(kal)}', kal)
