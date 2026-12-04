package app.pao.songbook;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Lets the web app hand the home screen widget what to show: the coming Sunday's line up as a small piece of text
 * (JSON). The widget is redrawn right away.
 */
@CapacitorPlugin(name = "LineupWidget")
public class LineupWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String json = call.getString("json");
        if (json == null) {
            call.reject("json is required");
            return;
        }
        Context context = getContext();
        context.getSharedPreferences(LineupWidgetProvider.PREFS, Context.MODE_PRIVATE).edit().putString(LineupWidgetProvider.KEY, json).apply();
        LineupWidgetProvider.refreshAll(context);
        call.resolve();
    }
}
