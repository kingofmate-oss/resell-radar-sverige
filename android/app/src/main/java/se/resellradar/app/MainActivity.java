package se.resellradar.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VintedWatcherPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
