package app.pao.songbook;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The home screen widget: the songs and keys of the coming Sunday's line up. The web app sends the text to show and
 * the chosen look (see LineupWidgetPlugin). Every song is always shown: when the widget is made smaller the text and
 * spacing shrink to fit, and when it is made bigger they grow.
 */
public class LineupWidgetProvider extends AppWidgetProvider {

    static final String PREFS = "pao_widget";
    static final String KEY = "json";

    private static final int[] ROWS = {R.id.row1, R.id.row2, R.id.row3, R.id.row4, R.id.row5, R.id.row6, R.id.row7};
    private static final int[] SLOTS = {R.id.slot1, R.id.slot2, R.id.slot3, R.id.slot4, R.id.slot5, R.id.slot6, R.id.slot7};
    private static final int[] TITLES = {R.id.title1, R.id.title2, R.id.title3, R.id.title4, R.id.title5, R.id.title6, R.id.title7};
    private static final int[] KEYS = {R.id.key1, R.id.key2, R.id.key3, R.id.key4, R.id.key5, R.id.key6, R.id.key7};

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) {
            renderOne(context, manager, id);
        }
    }

    /** Called when the person drags the widget to another size. */
    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle newOptions) {
        renderOne(context, manager, id);
    }

    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, LineupWidgetProvider.class));
        for (int id : ids) {
            renderOne(context, manager, id);
        }
    }

    private static void renderOne(Context context, AppWidgetManager manager, int id) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String json = prefs.getString(KEY, "");
        Bundle options = manager.getAppWidgetOptions(id);
        int widthDp = options != null ? options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250) : 250;
        int heightDp = options != null ? options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 180) : 180;
        manager.updateAppWidget(id, build(context, json, widthDp, heightDp));
    }

    private static float clamp(float v, float lo, float hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    private static RemoteViews build(Context context, String json, int widthDp, int heightDp) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_lineup);
        float density = context.getResources().getDisplayMetrics().density;

        // the look chosen in the app's Settings: dark (default), light or glass
        String look = "dark";
        JSONObject data = null;
        try {
            data = new JSONObject(json);
            look = data.optString("look", "dark");
        } catch (JSONException e) {
            data = null;
        }
        int background = R.drawable.widget_bg;
        int primary = 0xFFFFFFFF;
        int secondary = 0xFFB0B0B0;
        if ("light".equals(look)) {
            background = R.drawable.widget_bg_light;
            primary = 0xFF111111;
            secondary = 0xFF555555;
        } else if ("glass".equals(look)) {
            background = R.drawable.widget_bg_glass;
            primary = 0xFFFFFFFF;
            secondary = 0xFFE6E6E6;
        }
        views.setInt(R.id.widget_root, "setBackgroundResource", background);

        // size: the text shrinks or grows so that every song always fits
        int padDp = (int) clamp(Math.min(widthDp, heightDp) / 14f, 6f, 14f);
        int pad = Math.round(padDp * density);
        views.setViewPadding(R.id.widget_root, pad, pad, pad, pad);
        float headDp = clamp(heightDp / 9f, 12f, 28f);
        float rowDp = (heightDp - padDp * 2 - headDp - 4f) / 7f;
        boolean wide = widthDp >= 200;

        // the text follows the size of the box: as large as the row height allows, but never so wide that the longest
        // title or slot name would be cut off (the slot and title columns share the width 1 : 2)
        int longestTitle = 8;
        int longestSlot = 6;
        JSONArray sizing = data == null ? null : data.optJSONArray("rows");
        if (sizing != null) {
            for (int i = 0; i < Math.min(sizing.length(), ROWS.length); i++) {
                JSONObject r = sizing.optJSONObject(i);
                if (r != null) {
                    longestTitle = Math.max(longestTitle, r.optString("title", "").length());
                    longestSlot = Math.max(longestSlot, r.optString("slot", "").length());
                }
            }
        }
        float byHeight = rowDp * 0.8f;
        float keyDp = byHeight * 1.7f;
        float inner = Math.max(40f, widthDp - padDp * 2f - keyDp);
        float byTitle = (inner * 2f / 3f) / (longestTitle * 0.56f);
        float bySlot = (inner / 3f) / (longestSlot * 0.56f);
        float rowSp = clamp((float) Math.floor(Math.min(byHeight, Math.min(byTitle, bySlot))), 7f, 30f);

        // tapping the widget opens the app
        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launch != null) {
            PendingIntent pending = PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            views.setOnClickPendingIntent(R.id.widget_root, pending);
        }

        for (int row : ROWS) {
            views.setViewVisibility(row, View.GONE);
        }
        views.setViewVisibility(R.id.widget_empty, View.GONE);
        views.setTextViewText(R.id.widget_date, "");
        views.setTextColor(R.id.widget_date, primary);
        views.setTextColor(R.id.widget_brand, secondary);
        views.setTextColor(R.id.widget_empty, secondary);
        views.setTextViewTextSize(R.id.widget_date, TypedValue.COMPLEX_UNIT_SP, clamp(rowSp + 2f, 8f, 32f));
        views.setTextViewTextSize(R.id.widget_brand, TypedValue.COMPLEX_UNIT_SP, Math.max(7f, rowSp - 3f));
        views.setViewVisibility(R.id.widget_brand, wide ? View.VISIBLE : View.GONE);
        views.setTextViewTextSize(R.id.widget_empty, TypedValue.COMPLEX_UNIT_SP, rowSp);

        if (data == null) {
            views.setViewVisibility(R.id.widget_empty, View.VISIBLE);
            return views;
        }
        try {
            String date = wide ? data.optString("date", "") : data.optString("dateShort", data.optString("date", ""));
            views.setTextViewText(R.id.widget_date, date);
            JSONArray rows = data.optJSONArray("rows");
            int count = rows == null ? 0 : Math.min(rows.length(), ROWS.length);
            if (count == 0) {
                views.setViewVisibility(R.id.widget_empty, View.VISIBLE);
            }
            for (int i = 0; i < count; i++) {
                JSONObject r = rows.getJSONObject(i);
                views.setViewVisibility(ROWS[i], View.VISIBLE);
                views.setTextViewText(SLOTS[i], r.optString("slot", ""));
                views.setTextViewText(TITLES[i], r.optString("title", ""));
                views.setTextViewText(KEYS[i], r.optString("key", ""));
                views.setTextColor(SLOTS[i], secondary);
                views.setTextColor(TITLES[i], primary);
                views.setTextColor(KEYS[i], secondary);
                views.setTextViewTextSize(SLOTS[i], TypedValue.COMPLEX_UNIT_SP, rowSp);
                views.setTextViewTextSize(TITLES[i], TypedValue.COMPLEX_UNIT_SP, rowSp);
                views.setTextViewTextSize(KEYS[i], TypedValue.COMPLEX_UNIT_SP, rowSp);
            }
        } catch (JSONException e) {
            views.setViewVisibility(R.id.widget_empty, View.VISIBLE);
        }
        return views;
    }
}
