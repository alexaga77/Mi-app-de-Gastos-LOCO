package com.misgastos.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetBridgePlugin.class);
        registerPlugin(LiveBundlePlugin.class);
        LiveBundlePlugin.watchdog(this); // si la última actualización no arrancó, vuelve a la del APK
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // El tamaño de letra del sistema no descuadra el diseño de la app
        getBridge().getWebView().getSettings().setTextZoom(100);
    }
}
