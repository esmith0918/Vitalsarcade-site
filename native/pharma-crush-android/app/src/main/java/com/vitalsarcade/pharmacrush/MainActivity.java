package com.vitalsarcade.pharmacrush;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;
import java.io.ByteArrayInputStream;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "appassets.androidplatform.net";
    private static final String ENTRY = "https://" + ORIGIN + "/assets/index.html";
    private WebView game;
    private boolean exitDialogShowing;

    @Override public void onCreate(Bundle previous) {
        super.onCreate(previous);
        FrameLayout shell = new FrameLayout(this);
        shell.setBackgroundColor(Color.rgb(8, 21, 28));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            shell.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return insets;
            });
        } else {
            shell.setFitsSystemWindows(true);
        }
        game = new WebView(this);
        game.setBackgroundColor(Color.rgb(8, 21, 28));
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true); // Only packaged, trusted origin.
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setBuiltInZoomControls(false); // Game has its own Large Text + board pan.
        // Respect system font scale without double-scaling game measurements.
        // The bundled game controls tile typography; system scale applies to native UI.
        CookieManager.getInstance().setAcceptCookie(false);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();
        game.setWebViewClient(new WebViewClientCompat() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) && ORIGIN.equals(uri.getHost())) {
                    WebResourceResponse response = loader.shouldInterceptRequest(uri);
                    if (response != null) return response;
                }
                return new WebResourceResponse("text/plain", "UTF-8",
                    new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return true;
                return handleNavigation(request.getUrl(), request.hasGesture());
            }
            @Override @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleNavigation(Uri.parse(url), true);
            }
        });
        shell.addView(game, new FrameLayout.LayoutParams(-1, -1));
        setContentView(shell);
        shell.requestApplyInsets();
        game.loadUrl(ENTRY);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::requestExit);
        }
    }

    private boolean handleNavigation(Uri uri, boolean userGesture) {
        if ("https".equals(uri.getScheme()) && ORIGIN.equals(uri.getHost())
            && "/assets/index.html".equals(uri.getPath())) return false;
        String host = uri.getHost();
        boolean approved = "https".equals(uri.getScheme()) && host != null
            && (host.equals("vitalsarcade.com") || host.equals("dailymed.nlm.nih.gov")
                || host.equals("www.ncbi.nlm.nih.gov") || host.equals("pmc.ncbi.nlm.nih.gov")
                || host.equals("tally.so"));
        if (userGesture && approved) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
            catch (Exception ex) { Toast.makeText(this, "No browser is available.", Toast.LENGTH_SHORT).show(); }
        }
        return true; // Never load third-party pages into the game WebView.
    }

    // Android 12 and older, and 13-15 without the opt-in flag, still call this.
    // Android 16+ uses the OnBackInvokedCallback registered in onCreate.
    @Override @SuppressWarnings("deprecation") @SuppressLint("GestureBackNavigation")
    public void onBackPressed() { requestExit(); }

    private void requestExit() {
        if (exitDialogShowing || isFinishing()) return;
        exitDialogShowing = true;
        AlertDialog dialog = new AlertDialog.Builder(this)
            .setTitle("Exit Pharma Crush?")
            .setMessage("Your last completed turn and campaign stars are saved on this device.")
            .setNegativeButton("Keep playing", (d, w) -> {})
            .setPositiveButton("Exit", (d, w) -> { saveCurrentRun(); finish(); })
            .create();
        dialog.setOnDismissListener(d -> exitDialogShowing = false);
        dialog.show();
    }

    private void saveCurrentRun() {
        // The bundled game is a module script, so saveRun() is not a global. Its own
        // 'pagehide' listener calls saveRun(); dispatching that event reaches it.
        if (game != null) game.evaluateJavascript(
            "try{window.dispatchEvent(new Event('pagehide'))}catch(e){}", null);
    }

    @Override protected void onPause() {
        saveCurrentRun();
        if (game != null) {
            game.evaluateJavascript("try{if(typeof audio!=='undefined'&&audio)audio.suspend().catch(()=>{})}catch(e){}", null);
            game.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) {
            game.onResume();
            game.evaluateJavascript("try{if(typeof audio!=='undefined'&&audio&&state.sound&&!document.hidden)audio.resume().catch(()=>{})}catch(e){}", null);
        }
    }

    @Override protected void onDestroy() {
        if (game != null) {
            if (game.getParent() instanceof FrameLayout) ((FrameLayout)game.getParent()).removeView(game);
            game.stopLoading();
            game.destroy();
            game = null;
        }
        super.onDestroy();
    }
}
