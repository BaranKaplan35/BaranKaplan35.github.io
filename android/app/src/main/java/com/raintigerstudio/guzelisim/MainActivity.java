package com.raintigerstudio.guzelisim;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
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

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setBackgroundColor(0xFFF4F5F7);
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
        });
        // Android 15+ uygulamayı kenardan kenara çizer. WebView kendi iç boşluğunu (padding) dikkate almadığı için
        // onu bir çerçevenin içine koyup boşluğu çerçeveye veriyoruz: içerik saat/pil çubuğunun altına girmesin.
        android.widget.FrameLayout cerceve = new android.widget.FrameLayout(this);
        cerceve.setBackgroundColor(0xFFFFFFFF);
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
