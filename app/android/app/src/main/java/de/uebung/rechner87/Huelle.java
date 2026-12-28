package de.uebung.rechner87;

import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.view.View;
import android.view.Window;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.ColorUtils;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Färbt Fensterrand und Systemleisten wie die Oberfläche und merkt sich die Farbe für den nächsten Start. */
@CapacitorPlugin(name = "Huelle")
public class Huelle extends Plugin {

    @PluginMethod
    public void farbe(PluginCall call) {
        int farbe;
        try {
            farbe = Color.parseColor(call.getString("farbe", ""));
        } catch (IllegalArgumentException e) {
            call.reject("Unbekannte Farbe");
            return;
        }
        getActivity().getSharedPreferences("huelle", Context.MODE_PRIVATE).edit().putInt("farbe", farbe).apply();
        getActivity().runOnUiThread(() -> faerbe(getActivity(), getBridge().getWebView(), farbe));
        call.resolve();
    }

    static int gemerkt(Activity activity) {
        return activity.getSharedPreferences("huelle", Context.MODE_PRIVATE).getInt("farbe", ContextCompat.getColor(activity, R.color.grund));
    }

    static void faerbe(Activity activity, View webView, int farbe) {
        Window fenster = activity.getWindow();
        fenster.getDecorView().setBackgroundColor(farbe);
        webView.setBackgroundColor(farbe);
        boolean hell = ColorUtils.calculateLuminance(farbe) > 0.5;
        WindowInsetsControllerCompat leisten = WindowCompat.getInsetsController(fenster, fenster.getDecorView());
        leisten.setAppearanceLightStatusBars(hell);
        leisten.setAppearanceLightNavigationBars(hell);
    }
}
