package com.vitalsarcade.pharmacrush;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.HapticFeedbackConstants;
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
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.ByteArrayInputStream;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "appassets.androidplatform.net";
    private static final String ENTRY = "https://" + ORIGIN + "/assets/index.html";
    // The bundled game is a module script: its AudioContext ("audio") is not a global,
    // so native code cannot reach it by name. This shim runs before the game and only
    // records each AudioContext the page creates. The game owns its sound preference.
    private static final String AUDIO_SHIM = "(function(){if(window.__pcAudio)return;var l=[];"
        + "Object.defineProperty(window,'__pcAudio',{value:l});"
        + "['AudioContext','webkitAudioContext'].forEach(function(n){var O=window[n];if(!O)return;"
        + "var W=function(o){var c=o===undefined?new O():new O(o);l.push(c);return c;};"
        + "W.prototype=O.prototype;window[n]=W;});})();";
    // Silence on background. No native resume: the game resumes its own context on
    // 'visibilitychange' and before the next sound, and only when Sound is on.
    private static final String AUDIO_SUSPEND = "try{(window.__pcAudio||[]).forEach(function(c){"
        + "try{if(c.state==='running'){var p=c.suspend();if(p&&p.catch)p.catch(function(){});}}catch(e){}});}catch(e){}";
    private WebView game;
    private boolean exitDialogShowing;
    private boolean foreground;
    private long lastHaptic;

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
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(game, AUDIO_SHIM,
                Collections.singleton("https://" + ORIGIN));
        }
        // Origin-scoped messages: only a small set of haptic cues, never arbitrary native actions.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(game, "PharmaNative",
                Collections.singleton("https://" + ORIGIN),
                (view, message, sourceOrigin, isMainFrame, replyProxy) -> {
                    if (!foreground || !isMainFrame || !"https".equals(sourceOrigin.getScheme())
                        || !ORIGIN.equals(sourceOrigin.getHost())) return;
                    String cue;
                    try { cue = message.getData(); } catch (RuntimeException ignored) { return; }
                    if (cue == null) return;
                    int effect;
                    switch (cue) {
                        case "match": effect = HapticFeedbackConstants.CLOCK_TICK; break;
                        case "chain":
                        case "power":
                        case "win": effect = Build.VERSION.SDK_INT >= 30
                            ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.LONG_PRESS; break;
                        default: return;
                    }
                    long now = SystemClock.elapsedRealtime();
                    if (now - lastHaptic < 60) return;
                    lastHaptic = now;
                    // Respect the device's own touch feedback preference.
                    view.performHapticFeedback(effect);
                });
        }
        game.setWebViewClient(new WebViewClientCompat() {
            @Override public void onPageStarted(WebView view, String url, Bitmap favicon) {
                // Fallback for older WebView builds; the shim ignores a second run.
                view.evaluateJavascript(AUDIO_SHIM, null);
            }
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
                || host.equals("pubchem.ncbi.nlm.nih.gov") || host.equals("medlineplus.gov")
                || host.equals("www.fda.gov") || host.equals("www.nhlbi.nih.gov")
                || host.equals("tally.so"));
        if (userGesture && approved && uri.getUserInfo() == null
            && (uri.getPort() == -1 || uri.getPort() == 443)) {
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
        foreground = false;
        saveCurrentRun();
        if (game != null) {
            game.evaluateJavascript(AUDIO_SUSPEND, null);
            game.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        foreground = true;
        if (game != null) {
            game.onResume();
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
