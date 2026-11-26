package se.resellradar.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONArray;

/** Brygga mellan webbgränssnittet och VintedWatchService. */
@CapacitorPlugin(
        name = "VintedWatcher",
        permissions = {
                @Permission(alias = "notifications", strings = {Manifest.permission.POST_NOTIFICATIONS})
        }
)
public class VintedWatcherPlugin extends Plugin {

    private SharedPreferences prefs() {
        return VintedWatchService.prefs(getContext());
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (!saveConfig(call)) return;
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "notificationPermissionCallback");
            return;
        }
        startService(call);
    }

    @PermissionCallback
    private void notificationPermissionCallback(PluginCall call) {
        // Starta även om aviseringar nekades – fynden syns då i appen.
        startService(call);
    }

    private void startService(PluginCall call) {
        Context ctx = getContext();
        prefs().edit().putBoolean(VintedWatchService.KEY_RUNNING, true).apply();
        ContextCompat.startForegroundService(ctx, new Intent(ctx, VintedWatchService.class));
        call.resolve(buildStatus());
    }

    /** Sparar nya bevakningar/intervall. Tjänsten läser dem vid nästa koll. */
    @PluginMethod
    public void update(PluginCall call) {
        if (!saveConfig(call)) return;
        if (prefs().getBoolean(VintedWatchService.KEY_RUNNING, false)) {
            Context ctx = getContext();
            ContextCompat.startForegroundService(ctx, new Intent(ctx, VintedWatchService.class));
        }
        call.resolve(buildStatus());
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Context ctx = getContext();
        prefs().edit().putBoolean(VintedWatchService.KEY_RUNNING, false).apply();
        ctx.stopService(new Intent(ctx, VintedWatchService.class));
        call.resolve(buildStatus());
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(buildStatus());
    }

    @PluginMethod
    public void clearHits(PluginCall call) {
        prefs().edit().putString(VintedWatchService.KEY_HITS, "[]").apply();
        call.resolve(buildStatus());
    }

    @SuppressLint("BatteryLife")
    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        Context ctx = getContext();
        Intent intent;
        PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
        if (pm != null && !pm.isIgnoringBatteryOptimizations(ctx.getPackageName())) {
            intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            intent.setData(Uri.parse("package:" + ctx.getPackageName()));
        } else {
            intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            ctx.startActivity(intent);
        } catch (Exception e) {
            call.reject("Kunde inte öppna batteriinställningarna");
            return;
        }
        call.resolve();
    }

    private boolean saveConfig(PluginCall call) {
        JSArray watches = call.getArray("watches");
        if (watches == null) {
            call.reject("watches saknas");
            return false;
        }
        int interval = call.getInt("intervalSeconds", 120);
        prefs().edit()
                .putString(VintedWatchService.KEY_WATCHES, watches.toString())
                .putInt(VintedWatchService.KEY_INTERVAL, Math.max(30, interval))
                .apply();
        return true;
    }

    private JSObject buildStatus() {
        SharedPreferences p = prefs();
        JSObject status = new JSObject();
        status.put("running", p.getBoolean(VintedWatchService.KEY_RUNNING, false));
        status.put("lastCheck", p.getLong(VintedWatchService.KEY_LAST_CHECK, 0));
        status.put("lastError", p.getString(VintedWatchService.KEY_LAST_ERROR, null));
        try {
            status.put("hits", new JSArray(p.getString(VintedWatchService.KEY_HITS, "[]")));
        } catch (Exception e) {
            status.put("hits", new JSArray());
        }
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        status.put("batteryOptimized",
                pm != null && !pm.isIgnoringBatteryOptimizations(getContext().getPackageName()));
        return status;
    }
}
