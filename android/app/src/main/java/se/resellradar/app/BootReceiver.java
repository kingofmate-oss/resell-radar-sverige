package se.resellradar.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.content.ContextCompat;

/** Startar Vinted-bevakningen igen efter omstart om den var igång. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        if (!VintedWatchService.prefs(context).getBoolean(VintedWatchService.KEY_RUNNING, false)) return;
        try {
            ContextCompat.startForegroundService(context, new Intent(context, VintedWatchService.class));
        } catch (Exception ignored) {
            // Systemet tillät inte start just nu; användaren kan starta från appen.
        }
    }
}
