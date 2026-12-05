package app.pao.songbook;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BarColorPlugin.class);
        registerPlugin(LineupWidgetPlugin.class);
        super.onCreate(savedInstanceState);
        // no pinch zoom anywhere in the app (the font size is changed in Settings)
        android.webkit.WebSettings settings = getBridge().getWebView().getSettings();
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
    }
}
