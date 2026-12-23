package com.raintigerstudio.guzelisim;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.javascriptengine.JavaScriptIsolate;
import androidx.javascriptengine.JavaScriptSandbox;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.TimeUnit;

/**
 * Arka planda birkaç saatte bir yeni ilanları indirir, web uygulamasıyla AYNI eşleştirme kodunu
 * (eslestir.js, arama.js, ortak.js) telefonun içindeki JavaScript motorunda çalıştırır ve
 * daha önce görülmemiş uygun ilan varsa bildirim gösterir.
 */
public class Servis extends Worker {
    private static final String KANAL = "ilanlar";
    private static final String[] BETIKLER = {"eslestir.js", "arama.js", "ortak.js"};
    // Eşleştirme için gerekmeyen uzun alanlar (veri küçülsün)
    private static final String[] AT = {"ozet", "url", "nitelik", "ham", "calisma", "kurum", "basvuruYolu", "iskurUrl", "_ara", "ilanNo", "eklendi", "ilet"};

    public Servis(@NonNull Context c, @NonNull WorkerParameters p) { super(c, p); }

    static void planla(Context c) {
        Constraints k = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
        PeriodicWorkRequest r = new PeriodicWorkRequest.Builder(Servis.class, 3, TimeUnit.HOURS).setConstraints(k).build();
        WorkManager.getInstance(c).enqueueUniquePeriodicWork("ilan-kontrol", ExistingPeriodicWorkPolicy.KEEP, r);
    }

    static void hemen(Context c) {
        WorkManager.getInstance(c).enqueueUniqueWork("ilan-simdi", ExistingWorkPolicy.REPLACE, new OneTimeWorkRequest.Builder(Servis.class).build());
    }

    @NonNull
    @Override
    public Result doWork() {
        Context c = getApplicationContext();
        SharedPreferences sp = c.getSharedPreferences("guzelisim", Context.MODE_PRIVATE);
        String profil = sp.getString("profil", null);
        if (profil == null) return Result.success();
        try {
            JSONObject p = new JSONObject(profil);
            // İlanlar günde dört kez yenileniyor, kontrol sekiz kez yapılıyor: dosyalar değişmediyse hiç indirme.
            // Günde en az bir kez yine de tam kontrol yapılır ki "bitmeden 2 gün önce" hatırlatması kaçmasın.
            String ozet = profil.hashCode() + "|" + (System.currentTimeMillis() + 3 * 3600_000L) / 86_400_000L;
            String ozelDosya = sp.getString("ozelDosya", "");
            if (ozet.equals(sp.getString("sonOzet", "")) && ayni(sp, "veri/ilanlar.json") && (ozelDosya.isEmpty() || ayni(sp, "veri/" + ozelDosya)))
                return Result.success();
            sp.edit().remove("sonOzet").apply();
            JSONObject veri = new JSONObject(indirVeri(sp, "veri/ilanlar.json"));
            JSONObject ozel = null;
            ozelDosya = "";
            JSONArray iller = veri.optJSONArray("ozelIller");
            for (int i = 0; iller != null && i < iller.length(); i++) {
                JSONObject o = iller.getJSONObject(i);
                if (o.optString("il").toLowerCase(new Locale("tr")).equals(p.optString("il").toLowerCase(new Locale("tr")))) {
                    ozelDosya = o.getString("dosya");
                    ozel = new JSONObject(indirVeri(sp, "veri/" + ozelDosya));
                }
            }
            List<String[]> uygun = JavaScriptSandbox.isSupported() ? jsIleSuz(c, veri, ozel, profil) : null;
            if (uygun == null) return Result.success(); // motor yoksa sessiz geç (uygulama açılınca liste zaten güncel)

            Set<String> gorulen = new HashSet<>(sp.getStringSet("gorulen", new HashSet<>()));
            boolean ilk = !sp.getBoolean("ilkTamam", false);
            List<String[]> yeni = new ArrayList<>();
            Set<String> simdiki = new HashSet<>();
            for (String[] u : uygun) { simdiki.add(u[0]); if (!gorulen.contains(u[0])) yeni.add(u); }
            gorulen.addAll(simdiki);
            sp.edit().putStringSet("gorulen", gorulen).putBoolean("ilkTamam", true).putString("sonOzet", ozet).putString("ozelDosya", ozelDosya).apply();
            if (!ilk && !yeni.isEmpty()) bildir(c, yeni);
            return Result.success();
        } catch (Exception e) {
            return Result.retry();
        }
    }

    private List<String[]> jsIleSuz(Context c, JSONObject veri, JSONObject ozel, String profil) throws Exception {
        sadelestir(veri.optJSONArray("ilanlar"));
        JSONArray ozelIlan = ozel != null ? ozel.optJSONArray("ilanlar") : null;
        sadelestir(ozelIlan);
        try (JavaScriptSandbox kum = JavaScriptSandbox.createConnectedInstanceAsync(c).get(30, TimeUnit.SECONDS);
             JavaScriptIsolate js = kum.createIsolate()) {
            js.evaluateJavaScriptAsync("var window = globalThis;").get(10, TimeUnit.SECONDS);
            for (String b : BETIKLER) js.evaluateJavaScriptAsync(indir(MainActivity.SITE + b + "?t=" + (System.currentTimeMillis() / 3600000))).get(20, TimeUnit.SECONDS);
            // Veriyi parça parça gönder (tek seferde çok büyük metin bazı telefonlarda sınırı aşıyor)
            js.evaluateJavaScriptAsync("var V = {ilanlar: []}; var O = " + (ozel != null ? "{il: " + JSONObject.quote(ozel.optString("il")) + ", ilanlar: []}" : "null") + ";").get(10, TimeUnit.SECONDS);
            parcaParca(js, "V", veri.optJSONArray("ilanlar"));
            if (ozel != null) parcaParca(js, "O", ozelIlan);
            String sonuc = js.evaluateJavaScriptAsync("JSON.stringify(GuzelIsim.bildirimListesi(V, O, " + profil + "))").get(60, TimeUnit.SECONDS);
            JSONArray a = new JSONArray(sonuc);
            List<String[]> l = new ArrayList<>();
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                l.add(new String[]{o.getString("id"), o.optString("baslik"), o.optString("yer")});
            }
            return l;
        }
    }

    private static void parcaParca(JavaScriptIsolate js, String ad, JSONArray dizi) throws Exception {
        if (dizi == null) return;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < dizi.length(); i++) {
            if (sb.length() > 0) sb.append(',');
            sb.append(dizi.get(i).toString());
            if (sb.length() > 150_000 || i == dizi.length() - 1) {
                js.evaluateJavaScriptAsync(ad + ".ilanlar.push(..." + "[" + sb + "]);").get(20, TimeUnit.SECONDS);
                sb.setLength(0);
            }
        }
    }

    private static void sadelestir(JSONArray a) {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null) for (String k : AT) o.remove(k);
        }
    }

    /** Dosya son indirdiğimizden beri değişmedi mi? (gövde inmez) */
    private static boolean ayni(SharedPreferences sp, String yol) throws Exception {
        String e = sp.getString("etag:" + yol, "");
        if (e.isEmpty()) return false;
        HttpURLConnection h = (HttpURLConnection) new URL(MainActivity.SITE + yol).openConnection();
        h.setConnectTimeout(20000);
        h.setReadTimeout(30000);
        h.setRequestProperty("If-None-Match", e);
        try { return h.getResponseCode() == HttpURLConnection.HTTP_NOT_MODIFIED; } finally { h.disconnect(); }
    }

    private static String indirVeri(SharedPreferences sp, String yol) throws Exception {
        String[] etag = new String[1];
        String s = indir(MainActivity.SITE + yol, etag);
        sp.edit().putString("etag:" + yol, etag[0] == null ? "" : etag[0]).apply();
        return s;
    }

    private static String indir(String adres) throws Exception { return indir(adres, null); }

    private static String indir(String adres, String[] etag) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(adres).openConnection();
        h.setConnectTimeout(20000);
        h.setReadTimeout(30000);
        if (etag != null) etag[0] = h.getHeaderField("ETag");
        try (InputStream in = h.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[16384];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            return out.toString(StandardCharsets.UTF_8.name());
        } finally { h.disconnect(); }
    }

    private static void bildir(Context c, List<String[]> yeni) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(KANAL) == null)
            nm.createNotificationChannel(new NotificationChannel(KANAL, "Yeni uygun ilanlar", NotificationManager.IMPORTANCE_DEFAULT));
        // Tek ilan varsa bildirim o ilanı açar, birden çoksa listeyi. Kimlik "son:" ya da "<yakının no>:" ile başlayabilir.
        Intent git = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        String id = yeni.size() == 1 ? yeni.get(0)[0] : "";
        if (id.startsWith("iskur-") || id.startsWith("son:iskur-") || id.matches("(son:)?\\d+"))
            git.setAction(Intent.ACTION_VIEW).setData(Uri.parse(MainActivity.SITE + "#i=" + Uri.encode(id.replace("son:", ""))));
        PendingIntent ac = PendingIntent.getActivity(c, 0, git,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        // Son gün hatırlatmalarının kimliği "son:" ile başlar (ortak.js)
        int son = 0, duyuru = 0;
        for (String[] y : yeni) if (y[0].startsWith("son:")) son++; else if (y[0].startsWith("osym-")) duyuru++;
        int ilan = yeni.size() - son - duyuru;
        String baslik = ilan == 1 ? "Uygun yeni bir ilan var" : ilan > 1 ? ilan + " yeni uygun ilan var"
                : duyuru > 0 ? "Yeni KPSS duyurusu"
                : son == 1 ? "Kaydettiğin ilanın süresi bitiyor" : "Kaydettiğin " + son + " ilanın süresi bitiyor";
        StringBuilder metin = new StringBuilder();
        NotificationCompat.InboxStyle kutu = new NotificationCompat.InboxStyle();
        for (int i = 0; i < Math.min(5, yeni.size()); i++) {
            String satir = yeni.get(i)[1] + (yeni.get(i)[2].isEmpty() ? "" : " · " + yeni.get(i)[2]);
            kutu.addLine(satir);
            if (i < 2) metin.append(i > 0 ? ", " : "").append(satir);
        }
        NotificationCompat.Builder n = new NotificationCompat.Builder(c, KANAL)
                .setSmallIcon(R.drawable.ic_bildirim)
                .setColor(0xFF1B3A6B)
                .setContentTitle(baslik)
                .setContentText(metin)
                .setStyle(kutu)
                .setContentIntent(ac)
                .setAutoCancel(true);
        try { NotificationManagerCompat.from(c).notify(1, n.build()); } catch (SecurityException ignored) { }
    }
}
