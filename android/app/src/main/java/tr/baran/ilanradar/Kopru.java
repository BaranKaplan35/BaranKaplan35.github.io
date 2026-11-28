package tr.baran.ilanradar;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.webkit.JavascriptInterface;

/** Web uygulamasının çağırdığı köprü (window.RadarApp). */
public class Kopru {
    private final Activity a;
    Kopru(Activity a) { this.a = a; }

    /** Profil kaydedilince bildirim servisi aynı profille ilan süzer. Profil sadece telefonda kalır. */
    @JavascriptInterface
    public void profilKaydet(String json) {
        a.getSharedPreferences("radar", Context.MODE_PRIVATE).edit().putString("profil", json).apply();
    }

    @JavascriptInterface
    public void paylas(String metin) {
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, metin);
        a.runOnUiThread(() -> a.startActivity(Intent.createChooser(i, "Paylaş")));
    }

    @JavascriptInterface
    public int surum() { return BuildConfigSurum.KOD; }

    /** Test için: bildirim servisini hemen çalıştır. */
    @JavascriptInterface
    public void simdiKontrolEt() { Servis.hemen(a); }
}
