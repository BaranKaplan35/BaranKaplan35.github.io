package com.raintigerstudio.guzelisim;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.JavascriptInterface;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;

/** Web uygulamasının çağırdığı köprü (window.GuzelIsimApp). */
public class Kopru {
    private final MainActivity a;
    Kopru(MainActivity a) { this.a = a; }

    /** Profil kaydedilince bildirim servisi aynı profille ilan süzer. Profil sadece telefonda kalır. */
    @JavascriptInterface
    public void profilKaydet(String json) {
        android.content.SharedPreferences sp = a.getSharedPreferences("guzelisim", Context.MODE_PRIVATE);
        boolean ilk = !sp.contains("profil");
        sp.edit().putString("profil", json).apply();
        if (ilk) a.runOnUiThread(a::bildirimIzni);
    }

    @JavascriptInterface
    public void paylas(String metin) {
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, metin);
        a.runOnUiThread(() -> a.startActivity(Intent.createChooser(i, "Paylaş")));
    }

    /** İlan kartını (PNG, base64) ve bağlantıyı birlikte paylaş. */
    @JavascriptInterface
    public void paylasGorsel(String base64, String metin) {
        try {
            File klasor = new File(a.getCacheDir(), "paylas");
            if (!klasor.exists()) klasor.mkdirs();
            File f = new File(klasor, "guzel-isim.png");
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(base64, Base64.DEFAULT)); }
            Uri u = FileProvider.getUriForFile(a, "com.raintigerstudio.guzelisim.dosyalar", f);
            Intent i = new Intent(Intent.ACTION_SEND).setType("image/png")
                    .putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_TEXT, metin)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            a.runOnUiThread(() -> a.startActivity(Intent.createChooser(i, "İlanı paylaş")));
        } catch (Exception e) {
            paylas(metin);
        }
    }

    /** Sayfa açık ya da koyu görünüme geçince telefonun üst ve alt çubukları da uysun. */
    @JavascriptInterface
    public void tema(boolean koyu) { a.runOnUiThread(() -> a.tema(koyu)); }

    /** Profil sayfası "bildirimler açık / kapalı" yazısını buradan bilir. */
    @JavascriptInterface
    public boolean bildirimAcik() { return androidx.core.app.NotificationManagerCompat.from(a).areNotificationsEnabled(); }

    @JavascriptInterface
    public void bildirimAyari() {
        a.runOnUiThread(() -> a.startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, a.getPackageName())));
    }

    @JavascriptInterface
    public int surum() { return BuildConfigSurum.KOD; }

    /** Test için: bildirim servisini hemen çalıştır. */
    @JavascriptInterface
    public void simdiKontrolEt() { Servis.hemen(a); }
}
