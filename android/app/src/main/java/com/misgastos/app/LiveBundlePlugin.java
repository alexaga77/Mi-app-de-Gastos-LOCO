package com.misgastos.app;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Red de seguridad de las actualizaciones automáticas.
 * Antes de estrenar una versión descargada se marca "a prueba"; la web confirma al arrancar bien.
 * Si no confirma (pantalla en blanco, cierre), al abrir otra vez MainActivity vuelve a la del APK.
 */
@CapacitorPlugin(name = "LiveBundle")
public class LiveBundlePlugin extends Plugin {

    static final String PREFS = "mg_live";

    /** Llamar en MainActivity antes de super.onCreate */
    static void watchdog(Context ctx) {
        SharedPreferences live = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!live.getBoolean("trial", false)) return;
        ctx.getSharedPreferences(com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME, Context.MODE_PRIVATE)
            .edit().remove(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH).apply();
        live.edit().putBoolean("trial", false).putString("reverted", live.getString("trialId", "")).apply();
    }

    @PluginMethod
    public void beginTrial(PluginCall call) {
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putBoolean("trial", true).putString("trialId", call.getString("id", "")).commit();
        call.resolve();
    }

    /** La web arrancó bien. Devuelve la versión que se deshizo, si la hubo */
    @PluginMethod
    public void confirm(PluginCall call) {
        SharedPreferences live = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSObject ret = new JSObject();
        ret.put("reverted", live.getString("reverted", ""));
        live.edit().putBoolean("trial", false).remove("reverted").apply();
        call.resolve(ret);
    }
}
