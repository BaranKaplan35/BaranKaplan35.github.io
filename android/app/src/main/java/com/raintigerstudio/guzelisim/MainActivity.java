package com.raintigerstudio.guzelisim;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Insets;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;

/** Uygulamanın ekranı: Güzel İşim web uygulamasını tam ekran açar, dış bağlantıları tarayıcıya yollar. */
public class MainActivity extends ComponentActivity {
    static final String SITE = "https://barankaplan35.github.io/ilan/";
    private WebView web;
    private FrameLayout cerceve;
    private LinearLayout yok;   // "internet bağlantısı yok" ekranı
    private TextView yokBaslik, yokMetin;
    private Button yokDugme;
    private boolean hata, koyu;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " GuzelIsimApp/" + BuildConfigSurum.KOD);
        web.addJavascriptInterface(new Kopru(this), "GuzelIsimApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("barankaplan35.github.io".equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith("/ilan")
                        && !u.getPath().endsWith(".apk")) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }

            // Sayfa hiç açılamadıysa (ilk açılışta internet yok) Chrome'un hata sayfası yerine sade bir ekran göster.
            // Daha önce açılmış uygulama internetsiz de kendi önbelleğinden açılır, buraya düşmez.
            @Override
            public void onPageStarted(WebView v, String adres, Bitmap b) { hata = false; }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError h) {
                if (r.isForMainFrame()) { hata = true; baglantiYok(true); }
            }

            @Override
            public void onPageFinished(WebView v, String adres) { if (!hata) baglantiYok(false); }
        });
        // Android 15+ uygulamayı kenardan kenara çizer. WebView kendi iç boşluğunu (padding) dikkate almadığı için
        // onu bir çerçevenin içine koyup boşluğu çerçeveye veriyoruz: içerik saat/pil çubuğunun altına girmesin.
        cerceve = new FrameLayout(this);
        tema((getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES);
        cerceve.addView(web, new FrameLayout.LayoutParams(-1, -1));
        if (Build.VERSION.SDK_INT >= 30) {
            cerceve.setOnApplyWindowInsetsListener((View v, WindowInsets ins) -> {
                Insets i = ins.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        // Telefon yan çevrilince kameranın yanında siyah şerit kalmasın; boşluğu yukarıdaki çerçeve zaten bırakıyor
        if (Build.VERSION.SDK_INT >= 30) getWindow().getAttributes().layoutInDisplayCutoutMode = android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        setContentView(cerceve);
        // Görünüm ya da ekran yoğunluğu değişince ekran yeniden kurulur: açık olan sekme ya da ilan adresiyle geri gelir.
        // (WebView'in kendi durumunu geri yüklemek eski yakınlaştırmayı da getiriyor, yazılar ekrandan taşıyordu.)
        String acik = b != null ? b.getString("adres") : null;
        web.loadUrl(acik != null && acik.startsWith(SITE) ? acik : baslangic(getIntent()));

        if (getSharedPreferences("guzelisim", MODE_PRIVATE).contains("profil")) bildirimIzni();
        Servis.planla(this);

        // Geri tuşu: önce web içinde geri git (ilan ayrıntısı kapanır), en baştaysa uygulamadan çık.
        // Android 16'da onBackPressed artık çağrılmıyor; bu yöntem eski ve yeni sürümlerde çalışır.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (!hata && web.canGoBack()) { web.goBack(); return; }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });
    }

    /** Bildirim izni ilk açılışta değil, bilgiler girilip ilanlar gelince istenir: kişi neye izin verdiğini görsün. */
    void bildirimIzni() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
    }

    /** Saat ve gezinme çubuklarının rengini sayfanın açık ya da koyu görünümüne uydurur (web tarafı da çağırır). */
    void tema(boolean koyu) {
        this.koyu = koyu;
        if (yok != null) {
            yok.setBackgroundColor(koyu ? 0xFF0F141B : 0xFFF4F5F7);
            yokBaslik.setTextColor(koyu ? 0xFFE8ECF2 : 0xFF161C25);
            yokMetin.setTextColor(koyu ? 0xFFA6B0BF : 0xFF566173);
        }
        cerceve.setBackgroundColor(koyu ? 0xFF161C25 : 0xFFFFFFFF);
        web.setBackgroundColor(koyu ? 0xFF0F141B : 0xFFF4F5F7);
        getWindow().setStatusBarColor(koyu ? 0xFF161C25 : 0xFFFFFFFF);
        getWindow().setNavigationBarColor(koyu ? 0xFF161C25 : 0xFFFFFFFF);
        View d = getWindow().getDecorView();
        if (Build.VERSION.SDK_INT >= 30) {
            int acik = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            WindowInsetsController k = d.getWindowInsetsController();
            if (k != null) k.setSystemBarsAppearance(koyu ? 0 : acik, acik);
        } else {
            d.setSystemUiVisibility(koyu ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    /** Sayfa açılamadığında üstte duran ekran. Ayrı bir sayfa değil: geri tuşunun geçmişine karışmaz. */
    private void baglantiYok(boolean goster) {
        if (yok == null) {
            if (!goster) return;
            int d = Math.round(getResources().getDisplayMetrics().density);
            yok = new LinearLayout(this);
            yok.setOrientation(LinearLayout.VERTICAL);
            yok.setGravity(Gravity.CENTER);
            yok.setPadding(28 * d, 28 * d, 28 * d, 28 * d);
            yok.setClickable(true);
            yokBaslik = new TextView(this);
            yokBaslik.setTextSize(21);
            yokBaslik.setTypeface(Typeface.DEFAULT_BOLD);
            yokBaslik.setGravity(Gravity.CENTER);
            yokMetin = new TextView(this);
            yokMetin.setTextSize(16);
            yokMetin.setGravity(Gravity.CENTER);
            yokMetin.setPadding(0, 8 * d, 0, 24 * d);
            yokDugme = new Button(this);
            yokDugme.setAllCaps(false);
            yokDugme.setTextSize(16);
            yokDugme.setTypeface(Typeface.DEFAULT_BOLD);
            yokDugme.setTextColor(0xFFFFFFFF);
            yokDugme.setStateListAnimator(null);
            yokDugme.setPadding(28 * d, 0, 28 * d, 0);
            GradientDrawable g = new GradientDrawable();
            g.setColor(0xFF1B3A6B);
            g.setCornerRadius(10 * d);
            yokDugme.setBackground(new RippleDrawable(ColorStateList.valueOf(0x33FFFFFF), g, null));
            yokDugme.setOnClickListener(v -> yenidenDene());
            yok.addView(yokBaslik);
            yok.addView(yokMetin);
            yok.addView(yokDugme, new LinearLayout.LayoutParams(-2, 50 * d));
            cerceve.addView(yok, new FrameLayout.LayoutParams(-1, -1));
            tema(koyu);
        }
        if (goster) {
            boolean internet = getSystemService(ConnectivityManager.class).getActiveNetwork() != null;
            yokBaslik.setText(internet ? "Sayfa açılamadı" : "İnternet bağlantısı yok");
            yokMetin.setText(internet ? "Birazdan yeniden dene." : "Bağlantı gelince kendiliğinden açılır.");
            yokDugme.setText("Tekrar dene");
            yokDugme.setEnabled(true);
        }
        yok.setVisibility(goster ? View.VISIBLE : View.GONE);
    }

    private void yenidenDene() {
        if (yokDugme != null) { yokDugme.setText("Açılıyor…"); yokDugme.setEnabled(false); }
        if (web.getUrl() != null) web.reload(); else web.loadUrl(baslangic(getIntent()));
    }

    // İnternet geri gelince, "bağlantı yok" ekranı duruyorsa sayfayı kendiliğinden yeniden aç
    private final ConnectivityManager.NetworkCallback ag = new ConnectivityManager.NetworkCallback() {
        @Override public void onAvailable(Network n) { runOnUiThread(() -> web.postDelayed(() -> { if (hata) yenidenDene(); }, 700)); }
    };

    @Override protected void onStart() { super.onStart(); getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(ag); }

    @Override protected void onStop() { super.onStop(); getSystemService(ConnectivityManager.class).unregisterNetworkCallback(ag); }

    /** Paylaşılan bir ilan bağlantısıyla açıldıysa o adrese, değilse ana sayfaya git. */
    private String baslangic(Intent i) {
        Uri u = i != null ? i.getData() : null;
        if (u != null && "barankaplan35.github.io".equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith("/ilan"))
            return SITE + "?app=" + BuildConfigSurum.KOD + (u.getFragment() != null ? "#" + u.getFragment() : "");
        return SITE + "?app=" + BuildConfigSurum.KOD;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (i != null && i.getData() != null) { setIntent(i); web.loadUrl(baslangic(i)); }
    }

    @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); o.putString("adres", web.getUrl()); }


}
