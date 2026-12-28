package de.uebung.rechner87;

import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    /** Spätestens dann verschwindet das Startbild, auch wenn die Seite noch nicht gezeichnet ist. */
    private static final long HOECHSTENS_MS = 3000;

    private boolean gezeichnet = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        long beginn = SystemClock.uptimeMillis();
        SplashScreen startbild = SplashScreen.installSplashScreen(this);
        startbild.setKeepOnScreenCondition(() -> !gezeichnet && SystemClock.uptimeMillis() - beginn < HOECHSTENS_MS);
        registerPlugin(Huelle.class);
        bridgeBuilder.addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageCommitVisible(WebView view, String url) {
                    gezeichnet = true;
                    reportFullyDrawn();
                }
            }
        );
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (bridge == null) {
            // Ohne WebView zeigt Capacitor eine Hinweisseite, die das Startbild nicht verdecken darf.
            gezeichnet = true;
            return;
        }
        // Sonst vergrößert die WebView die Beschriftung mit der Systemschrift, bis sie nicht mehr auf die Tasten passt.
        bridge.getWebView().getSettings().setTextZoom(100);
        Huelle.faerbe(this, bridge.getWebView(), Huelle.gemerkt(this));
        getOnBackPressedDispatcher()
            .addCallback(
                this,
                new OnBackPressedCallback(true) {
                    @Override
                    public void handleOnBackPressed() {
                        bridge.getWebView().evaluateJavascript("!!(window.zurueck && window.zurueck())", (erledigt) -> {
                            if (!"true".equals(erledigt)) moveTaskToBack(true);
                        });
                    }
                }
            );
    }

    /** Damit „Wie System“ sofort folgt: Die WebView liest hell oder dunkel aus dem Theme, das hier nicht neu geladen wird. */
    @Override
    public void onConfigurationChanged(Configuration neu) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) getTheme().rebase();
        super.onConfigurationChanged(neu);
        // Capacitor setzt die Leisten nach dem Wechsel zurück, deshalb danach noch einmal färben.
        if (bridge != null) getWindow().getDecorView().post(() -> Huelle.faerbe(this, bridge.getWebView(), Huelle.gemerkt(this)));
    }
}
