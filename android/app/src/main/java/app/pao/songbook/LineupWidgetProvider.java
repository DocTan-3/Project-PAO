package app.pao.songbook;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The home screen widget: the songs and keys of the coming Sunday's line up. The web app sends the text to show
 * (see LineupWidgetPlugin) whenever the line ups or songs change, and the widget just draws it.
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
        render(context, manager, ids);
    }

    /** Draw the saved line up on every widget. */
    static void render(Context context, AppWidgetManager manager, int[] ids) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String json = prefs.getString(KEY, "");
        for (int id : ids) {
            manager.updateAppWidget(id, build(context, json));
        }
    }

    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, LineupWidgetProvider.class));
        if (ids.length > 0) {
            render(context, manager, ids);
        }
    }

    private static RemoteViews build(Context context, String json) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_lineup);
        // tapping the widget opens the app
        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launch != null) {
            PendingIntent pending = PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            views.setOnClickPendingIntent(R.id.widget_root, pending);
        }
        for (int row : ROWS) {
            views.setViewVisibility(row, View.GONE);
        }
        views.setViewVisibility(R.id.widget_more, View.GONE);
        views.setViewVisibility(R.id.widget_empty, View.GONE);
        views.setTextViewText(R.id.widget_date, "");
        try {
            JSONObject data = new JSONObject(json);
            views.setTextViewText(R.id.widget_date, data.optString("date", ""));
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
            }
            String more = data.optString("more", "");
            if (!more.isEmpty()) {
                views.setTextViewText(R.id.widget_more, more);
                views.setViewVisibility(R.id.widget_more, View.VISIBLE);
            }
        } catch (JSONException e) {
            views.setViewVisibility(R.id.widget_empty, View.VISIBLE);
        }
        return views;
    }
}
