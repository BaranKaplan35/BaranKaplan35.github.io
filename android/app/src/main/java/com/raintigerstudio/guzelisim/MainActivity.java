package com.raintigerstudio.guzelisim;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;

/** Uygulamanın ekranı: Güzel İşim web uygulamasını tam ekran açar, dış bağlantıları tarayıcıya yollar. */
public class MainActivity extends ComponentActivity {
    static final String SITE = "https://barankaplan35.github.io/ilan/";
    private WebView web;
    private android.widget.FrameLayout cerceve;
    private boolean hataSayfasi;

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
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError h) {
                if (!r.isForMainFrame()) return;
                hataSayfasi = true;
                v.loadDataWithBaseURL(SITE + "baglanti-yok", BAGLANTI_YOK, "text/html", "utf-8", null);
            }

            // Bağlantı gelip sayfa açılınca geri tuşu "bağlantı yok" ekranına dönmesin
            @Override
            public void onPageFinished(WebView v, String adres) {
                if (hataSayfasi && adres != null && adres.startsWith(SITE) && !adres.endsWith("baglanti-yok")) { hataSayfasi = false; v.clearHistory(); }
            }
        });
        // Android 15+ uygulamayı kenardan kenara çizer. WebView kendi iç boşluğunu (padding) dikkate almadığı için
        // onu bir çerçevenin içine koyup boşluğu çerçeveye veriyoruz: içerik saat/pil çubuğunun altına girmesin.
        cerceve = new android.widget.FrameLayout(this);
        tema((getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES);
        cerceve.addView(web, new android.widget.FrameLayout.LayoutParams(-1, -1));
        if (Build.VERSION.SDK_INT >= 30) {
            cerceve.setOnApplyWindowInsetsListener((View v, WindowInsets ins) -> {
                Insets i = ins.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(cerceve);
        if (b != null) web.restoreState(b); else web.loadUrl(baslangic(getIntent()));

        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        Servis.planla(this);

        // Geri tuşu: önce web içinde geri git (ilan ayrıntısı kapanır), en baştaysa uygulamadan çık.
        // Android 16'da onBackPressed artık çağrılmıyor; bu yöntem eski ve yeni sürümlerde çalışır.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (web.canGoBack()) { web.goBack(); return; }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });
    }

    /** Saat ve gezinme çubuklarının rengini sayfanın açık ya da koyu görünümüne uydurur (web tarafı da çağırır). */
    void tema(boolean koyu) {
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

    private static final String BAGLANTI_YOK = "<!doctype html><html lang=tr><meta charset=utf-8><meta name=viewport content='width=device-width'>"
            + "<style>:root{color-scheme:light dark}body{font:16px/1.5 sans-serif;display:grid;place-content:center;min-height:90vh;margin:0;padding:24px;text-align:center}"
            + "a{display:inline-block;margin-top:20px;background:#1b3a6b;color:#fff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:10px}</style>"
            + "<h2>İnternet bağlantısı yok</h2><div>Bağlantını kontrol edip tekrar dene.</div><div><a href='" + SITE + "?app=" + BuildConfigSurum.KOD + "'>Tekrar dene</a></div></html>";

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
        if (i != null && i.getData() != null) web.loadUrl(baslangic(i));
    }

    @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }


}
