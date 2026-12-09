package com.misgastos.app;

import android.content.Context;
import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Puente JS ↔ widget: guarda los textos del widget y avisa a la web cuando se pulsa "+". */
@CapacitorPlugin(name = "GastosWidget")
public class WidgetBridgePlugin extends Plugin {

    private String pendingAction;

    @Override
    public void load() {
        Intent i = getActivity().getIntent();
        if (i != null && GastosWidget.ACTION_ADD.equals(i.getAction())) pendingAction = "add";
    }

    // La app ya estaba abierta y se pulsa "+" en el widget
    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (intent != null && GastosWidget.ACTION_ADD.equals(intent.getAction())) {
            JSObject data = new JSObject();
            data.put("action", "add");
            notifyListeners("action", data, true);
        }
    }

    @PluginMethod
    public void update(PluginCall call) {
        getContext().getSharedPreferences(GastosWidget.PREFS, Context.MODE_PRIVATE).edit()
            .putString("month", call.getString("month", ""))
            .putString("label", call.getString("label", "Este mes"))
            .putString("total", call.getString("total", "—"))
            .putString("delta", call.getString("delta", ""))
            .putString("trend", call.getString("trend", ""))
            .apply();
        GastosWidget.refreshAll(getContext());
        call.resolve();
    }

    // La app se abrió en frío desde el "+": se entrega una sola vez
    @PluginMethod
    public void takeLaunchAction(PluginCall call) {
        JSObject ret = new JSObject();
        if (pendingAction != null) ret.put("action", pendingAction);
        pendingAction = null;
        getActivity().setIntent(new Intent(Intent.ACTION_MAIN));
        call.resolve(ret);
    }
}
