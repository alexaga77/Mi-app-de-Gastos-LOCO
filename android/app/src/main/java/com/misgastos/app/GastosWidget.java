package com.misgastos.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/** Widget de inicio: gasto del mes en curso y botón "+" para apuntar. Los datos los manda la app. */
public class GastosWidget extends AppWidgetProvider {

    static final String PREFS = "mis_gastos_widget";
    static final String ACTION_ADD = "com.misgastos.app.ADD";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, GastosWidget.class));
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    static RemoteViews build(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_gastos);
        String month = new SimpleDateFormat("yyyy-MM", Locale.US).format(new Date());
        boolean fresh = month.equals(p.getString("month", ""));

        // Si ha empezado otro mes y la app no se ha abierto, no se enseña la cifra vieja
        v.setTextViewText(R.id.widget_label, fresh ? p.getString("label", "Este mes") : "Este mes");
        // 5 de enero (hora de Madrid): felicitación en el widget
        SimpleDateFormat day = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        day.setTimeZone(TimeZone.getTimeZone("Europe/Madrid"));
        if ("2027-01-05".equals(day.format(new Date()))) v.setTextViewText(R.id.widget_label, "¡Feliz cumple, Alex! 🎂");
        v.setTextViewText(R.id.widget_total, fresh ? p.getString("total", "—") : "—");
        v.setTextViewText(R.id.widget_delta, fresh ? p.getString("delta", "") : "Abre la app para actualizar");
        String trend = fresh ? p.getString("trend", "") : "";
        v.setTextColor(R.id.widget_delta, "up".equals(trend) ? 0xFFFF8D9F : "down".equals(trend) ? 0xFF7EE0B0 : 0xFFA19D98);

        v.setOnClickPendingIntent(R.id.widget_info, open(ctx, Intent.ACTION_MAIN, 0));
        v.setOnClickPendingIntent(R.id.widget_add, open(ctx, ACTION_ADD, 1));
        return v;
    }

    private static PendingIntent open(Context ctx, String action, int requestCode) {
        Intent i = new Intent(ctx, MainActivity.class).setAction(action);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, requestCode, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
