package app.pao.songbook;

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.view.Window;
import androidx.core.graphics.ColorUtils;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Paints the area behind the phone's status bar and navigation bar in the app's own background colour, so the
 * bars always match the app. The icons and the clock are made dark on a light colour and light on a dark colour,
 * so they stay readable even when the phone is in dark mode and the app is in its Day look. The web app calls this
 * whenever its palette or Day/Night look changes. The same colours are applied again every time the app comes back
 * to the screen and after every change of the screen configuration (rotating a tablet, resizing the window), because
 * Android's system bars library resets the icons to follow the phone's own light or dark setting then.
 */
@CapacitorPlugin(name = "BarColor")
public class BarColorPlugin extends Plugin {

    private int lastColor = 0;
    private boolean hasColor = false;

    @PluginMethod
    public void set(PluginCall call) {
        String hex = call.getString("color");
        if (hex == null) {
            call.reject("color is required");
            return;
        }
        final int color;
        try {
            color = Color.parseColor(hex);
        } catch (IllegalArgumentException e) {
            call.reject("not a colour: " + hex);
            return;
        }
        lastColor = color;
        hasColor = true;
        getActivity().runOnUiThread(() -> {
            apply(color);
            call.resolve();
        });
    }

    private void apply(int color) {
        Window window = getActivity().getWindow();
        window.getDecorView().setBackgroundColor(color);
        window.setStatusBarColor(color);
        window.setNavigationBarColor(color);
        // dark icons on a light background, light icons on a dark one, whatever the phone's own setting is
        boolean lightBackground = ColorUtils.calculateLuminance(color) > 0.5;
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
        controller.setAppearanceLightStatusBars(lightBackground);
        controller.setAppearanceLightNavigationBars(lightBackground);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            // stop the phone from adding its own grey scrim behind the bars
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
    }

    /** Apply the last colours again, a moment later, so they win over anything that reset them. */
    private void reapply() {
        if (!hasColor || getActivity() == null) {
            return;
        }
        final int color = lastColor;
        getActivity().getWindow().getDecorView().postDelayed(() -> apply(color), 150);
        getActivity().getWindow().getDecorView().postDelayed(() -> apply(color), 600);
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        reapply();
    }

    @Override
    protected void handleOnStart() {
        super.handleOnStart();
        reapply();
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        reapply();
    }
}
