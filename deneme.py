# Uygulamayı sanal telefonda gerçekten açıp gezer; ekran görüntülerini ve hata kayıtlarını sonuc/ klasörüne koyar.
import subprocess as sp, time, re, os, json
import xml.etree.ElementTree as ET
os.makedirs('sonuc', exist_ok=True); PK = 'com.raintigerstudio.guzelisim'; log = open('sonuc/gunluk.txt', 'w')
def sh(*a, t=60):
    r = sp.run(['adb', 'shell', *a], capture_output=True, text=True, timeout=t); return r.stdout + r.stderr
def yaz(*a): print(*a, flush=True); print(*a, file=log, flush=True)
n = 0
def cek(ad):
    global n; n += 1
    open(f'sonuc/{n:02d}-{ad}.png', 'wb').write(sp.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout); yaz('ekran', n, ad)
def agac():
    for _ in range(4):
        sh('uiautomator', 'dump', '/sdcard/u.xml'); x = sp.run(['adb', 'exec-out', 'cat', '/sdcard/u.xml'], capture_output=True, text=True).stdout
        try: return ET.fromstring(x)
        except Exception: time.sleep(2)
    return ET.fromstring('<a/>')
def metinler(): return [x.get('text') or x.get('content-desc') for x in agac().iter('node') if x.get('text') or x.get('content-desc')]
def bas(yazi, tam=False, son=False):
    L = [x for x in agac().iter('node') if (lambda s: s == yazi if tam else yazi in s)((x.get('text') or '') or (x.get('content-desc') or ''))]
    if not L: yaz('  BULUNAMADI', yazi, metinler()[:25]); return False
    a = list(map(int, re.findall(r'\d+', (L[-1] if son else L[0]).get('bounds')))); sh('input', 'tap', str((a[0] + a[2]) // 2), str((a[1] + a[3]) // 2)); time.sleep(2); return True
def kaydir(y=900): sh('input', 'swipe', '500', '1700', '500', str(1700 - y), '300'); time.sleep(1)
def onde():
    m = re.search(r'mCurrentFocus=.*', sh('dumpsys', 'window')); return m.group(0) if m else '?'
yaz(sp.run(['adb', 'install', 'android/app/build/outputs/apk/release/app-release.apk'], capture_output=True, text=True).stdout)
sh('pm', 'grant', PK, 'android.permission.POST_NOTIFICATIONS'); sh('logcat', '-c')
# 1 internetsiz ilk açılış
sh('svc', 'wifi', 'disable'); sh('svc', 'data', 'disable'); time.sleep(3)
sh('am', 'start', '-W', '-n', PK + '/.MainActivity'); time.sleep(8); cek('internetsiz-ilk'); yaz(metinler()[:6])
sh('svc', 'wifi', 'enable'); sh('svc', 'data', 'enable'); time.sleep(12); bas('Tekrar dene'); time.sleep(12); cek('kurulum'); yaz(metinler()[:12])
# 2 kurulum ve geri tuşu
bas('Lise', True); bas('Erkek', True); bas('Devam et'); time.sleep(1); cek('adim2'); sh('input', 'keyevent', 'BACK'); time.sleep(2); yaz('geri sonrası', [x for x in metinler() if 'Adım' in x], onde())
bas('Devam et'); bas('Devam et'); cek('adim3')
if not bas('Seç', True): bas('İlçe')
time.sleep(1); cek('ilce-secimi'); bas('Balçova') or bas('Aliağa'); time.sleep(1); bas('Devam et'); time.sleep(1); kaydir(1200); kaydir(1200); kaydir(1200); bas('İlanları göster'); time.sleep(8); cek('liste'); yaz(metinler()[:20])
# 3 ilan, geri tuşu
sh('input', 'swipe', '500', '1700', '500', '900', '300'); time.sleep(1); cek('liste-kaydir'); sh('input', 'tap', '400', '1200'); time.sleep(3); cek('ayrinti'); sh('input', 'keyevent', 'BACK'); time.sleep(2); cek('geri-liste'); yaz('geri sonrası', onde())
bas('Filtrele'); cek('filtre'); sh('input', 'keyevent', 'BACK'); time.sleep(2); yaz('filtre geri', onde()); cek('filtre-geri')
bas('Tüm ilanlar'); time.sleep(1); sh('input', 'keyevent', 'BACK'); time.sleep(2); yaz('sekme geri', onde())
# 4 koyu tema
sh('cmd', 'uimode', 'night', 'yes'); time.sleep(12); cek('koyu'); sh('input', 'tap', '400', '1200'); time.sleep(3); cek('koyu-ayrinti'); sh('input', 'keyevent', 'BACK'); time.sleep(1); sh('cmd', 'uimode', 'night', 'no'); time.sleep(10); cek('acik')
# 5 bağlantıyla açma (bildirime dokunmakla aynı yol)
sh('am', 'start', '-a', 'android.intent.action.VIEW', '-n', PK + '/.MainActivity', '-d', "'https://barankaplan35.github.io/ilan/#i=" + os.environ.get('ILAN', 'iskur-00009944162') + "'"); time.sleep(6); cek('baglanti')
sh('input', 'keyevent', 'BACK'); time.sleep(2); cek('baglanti-geri')
# 6 internetsiz ikinci açılış
sh('am', 'force-stop', PK); sh('svc', 'wifi', 'disable'); sh('svc', 'data', 'disable'); time.sleep(4); sh('am', 'start', '-W', '-n', PK + '/.MainActivity'); time.sleep(10); cek('internetsiz-ikinci'); yaz(metinler()[:8]); sh('svc', 'wifi', 'enable'); sh('svc', 'data', 'enable'); time.sleep(10)
# 7 bildirim servisi
j = re.findall(r'JOB #u0a\d+/(\d+):.*' + PK.replace('.', r'\.'), sh('dumpsys', 'jobscheduler')); yaz('işler', j)
for x in j[:4]: yaz(sh('cmd', 'jobscheduler', 'run', '-f', PK, x))
time.sleep(40); L = sh('logcat', '-d', t=120); open('sonuc/logcat.txt', 'w').write('\n'.join(l for l in L.split('\n') if re.search(r'FATAL|AndroidRuntime|WM-|guzelisim|chromium|WorkerWrapper', l))[-60000:])
yaz('ÇÖKME', len(re.findall('FATAL EXCEPTION', L))); yaz('WM', [l[-160:] for l in L.split('\n') if 'WM-WorkerWrapper' in l][-6:])
