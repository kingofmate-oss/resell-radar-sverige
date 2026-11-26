package se.resellradar.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.ServiceCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Förgrundstjänst som söker efter nya annonser på Vinted med jämna mellanrum
 * och skickar en avisering för varje ny annons som matchar en bevakning.
 * Bevakningarna och resultaten lagras i SharedPreferences så att både tjänsten
 * och appens gränssnitt (via VintedWatcherPlugin) kan läsa dem.
 */
public class VintedWatchService extends Service {

    static final String TAG = "VintedWatch";
    static final String PREFS = "vinted_watch";
    static final String KEY_WATCHES = "watches";
    static final String KEY_INTERVAL = "interval";
    static final String KEY_RUNNING = "running";
    static final String KEY_SEEN = "seen";
    static final String KEY_HITS = "hits";
    static final String KEY_LAST_CHECK = "lastCheck";
    static final String KEY_LAST_ERROR = "lastError";
    static final String ACTION_STOP = "se.resellradar.app.STOP_WATCH";

    private static final String CHANNEL_STATUS = "watch_status";
    private static final String CHANNEL_HITS = "vinted_hits";
    private static final int STATUS_NOTIFICATION_ID = 1;
    private static final int MAX_HITS = 100;
    private static final int MAX_SEEN_PER_WATCH = 500;
    private static final String BASE = "https://www.vinted.se";
    private static final String USER_AGENT =
            "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";

    private ScheduledExecutorService executor;
    private PowerManager.WakeLock wakeLock;
    private int currentInterval = -1;
    private final Map<String, String> cookies = new LinkedHashMap<>();

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        createChannels();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            prefs(this).edit().putBoolean(KEY_RUNNING, false).apply();
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }

        startInForeground(statusNotification("Startar bevakning…"));

        int interval = Math.max(30, prefs(this).getInt(KEY_INTERVAL, 120));
        if (executor != null && interval != currentInterval) {
            // Nytt intervall – starta om schemat
            executor.shutdownNow();
            executor = null;
        }
        if (executor == null) {
            if (wakeLock == null) acquireWakeLock();
            currentInterval = interval;
            executor = Executors.newSingleThreadScheduledExecutor();
            executor.scheduleWithFixedDelay(this::safePoll, 0, interval, TimeUnit.SECONDS);
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        if (executor != null) {
            executor.shutdownNow();
            executor = null;
        }
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
        super.onDestroy();
    }

    // ---------------------------------------------------------------- polling

    private void safePoll() {
        try {
            poll();
        } catch (Throwable t) {
            Log.w(TAG, "Bevakningen misslyckades", t);
            prefs(this).edit().putString(KEY_LAST_ERROR, String.valueOf(t.getMessage())).apply();
            updateStatus("Fel vid senaste kollen – försöker igen");
        }
    }

    private void poll() throws Exception {
        SharedPreferences p = prefs(this);
        JSONArray watches = new JSONArray(p.getString(KEY_WATCHES, "[]"));
        JSONObject seenAll = new JSONObject(p.getString(KEY_SEEN, "{}"));
        JSONArray hits = new JSONArray(p.getString(KEY_HITS, "[]"));
        int active = 0;
        int newHits = 0;
        String error = null;

        for (int i = 0; i < watches.length(); i++) {
            JSONObject watch = watches.getJSONObject(i);
            if (!watch.optBoolean("enabled", true)) continue;
            String query = watch.optString("query", "").trim();
            if (query.isEmpty()) continue;
            active++;

            String watchId = watch.optString("id", query);
            double maxPrice = watch.optDouble("maxPrice", Double.NaN);
            double sellPrice = watch.optDouble("sellPrice", Double.NaN);

            JSONArray items;
            try {
                items = fetchItems(query, maxPrice);
            } catch (Exception e) {
                error = query + ": " + e.getMessage();
                continue;
            }

            boolean firstRun = !seenAll.has(watchId);
            JSONArray seenArr = seenAll.optJSONArray(watchId);
            if (seenArr == null) seenArr = new JSONArray();
            Set<String> seen = new HashSet<>();
            for (int s = 0; s < seenArr.length(); s++) seen.add(seenArr.optString(s));

            // Äldst först så att aviseringarna kommer i rätt ordning
            for (int j = items.length() - 1; j >= 0; j--) {
                JSONObject item = items.optJSONObject(j);
                if (item == null) continue;
                String id = item.optString("id", "");
                if (id.isEmpty() || seen.contains(id)) continue;
                seen.add(id);
                seenArr.put(id);

                double price = parsePrice(item);
                if (!Double.isNaN(maxPrice) && !Double.isNaN(price) && price > maxPrice) continue;
                // Första körningen sparar bara befintliga annonser, så att du
                // inte får en avisering för allt som redan låg ute.
                if (firstRun) continue;

                JSONObject hit = toHit(item, watch, price, sellPrice);
                hits = prepend(hits, hit);
                notifyHit(hit);
                newHits++;
            }

            // Begränsa minnet per bevakning
            while (seenArr.length() > MAX_SEEN_PER_WATCH) seenArr.remove(0);
            seenAll.put(watchId, seenArr);
        }

        while (hits.length() > MAX_HITS) hits.remove(hits.length() - 1);

        p.edit()
                .putString(KEY_SEEN, seenAll.toString())
                .putString(KEY_HITS, hits.toString())
                .putLong(KEY_LAST_CHECK, System.currentTimeMillis())
                .putString(KEY_LAST_ERROR, error)
                .apply();

        String time = new SimpleDateFormat("HH:mm", new Locale("sv", "SE")).format(new Date());
        String status = active == 1 ? "1 bevakning" : active + " bevakningar";
        status += " · senast kollat " + time;
        if (newHits > 0) status += " · " + newHits + " nya";
        if (error != null) status += " · fel: " + error;
        updateStatus(status);
    }

    private JSONArray fetchItems(String query, double maxPrice) throws Exception {
        StringBuilder url = new StringBuilder(BASE)
                .append("/api/v2/catalog/items?page=1&per_page=30&order=newest_first&search_text=")
                .append(URLEncoder.encode(query, "UTF-8"));
        if (!Double.isNaN(maxPrice)) url.append("&price_to=").append((long) Math.floor(maxPrice));

        if (cookies.isEmpty()) refreshSession();
        HttpResult res = get(url.toString(), "application/json");
        if (res.code == 401 || res.code == 403) {
            // Sessionen har gått ut – hämta en ny och försök en gång till
            cookies.clear();
            refreshSession();
            res = get(url.toString(), "application/json");
        }
        if (res.code != 200) throw new Exception("Vinted svarade " + res.code);
        JSONObject root = new JSONObject(res.body);
        JSONArray items = root.optJSONArray("items");
        return items != null ? items : new JSONArray();
    }

    private void refreshSession() throws Exception {
        get(BASE + "/", "text/html");
    }

    private static class HttpResult {
        int code;
        String body;
    }

    private HttpResult get(String urlStr, String accept) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        try {
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(20000);
            conn.setRequestProperty("User-Agent", USER_AGENT);
            conn.setRequestProperty("Accept", accept);
            conn.setRequestProperty("Accept-Language", "sv-SE,sv;q=0.9");
            if (!cookies.isEmpty()) {
                StringBuilder c = new StringBuilder();
                for (Map.Entry<String, String> e : cookies.entrySet()) {
                    if (c.length() > 0) c.append("; ");
                    c.append(e.getKey()).append('=').append(e.getValue());
                }
                conn.setRequestProperty("Cookie", c.toString());
            }

            HttpResult res = new HttpResult();
            res.code = conn.getResponseCode();

            Map<String, List<String>> headers = conn.getHeaderFields();
            for (Map.Entry<String, List<String>> h : headers.entrySet()) {
                if (h.getKey() == null || !h.getKey().equalsIgnoreCase("Set-Cookie")) continue;
                for (String raw : h.getValue()) {
                    String pair = raw.split(";", 2)[0];
                    int eq = pair.indexOf('=');
                    if (eq > 0) cookies.put(pair.substring(0, eq).trim(), pair.substring(eq + 1).trim());
                }
            }

            InputStream in = res.code >= 400 ? conn.getErrorStream() : conn.getInputStream();
            res.body = in != null ? readAll(in) : "";
            return res;
        } finally {
            conn.disconnect();
        }
    }

    private static String readAll(InputStream in) throws Exception {
        try (InputStream is = in) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = is.read(buf)) != -1) out.write(buf, 0, n);
            return out.toString("UTF-8");
        }
    }

    // ---------------------------------------------------------------- parsing

    private static double parsePrice(JSONObject item) {
        Object price = item.opt("price");
        if (price instanceof JSONObject) {
            return parseNumber(((JSONObject) price).opt("amount"));
        }
        return parseNumber(price);
    }

    private static double parseNumber(Object value) {
        if (value instanceof Number) return ((Number) value).doubleValue();
        if (value instanceof String) {
            try {
                return Double.parseDouble(((String) value).replace(",", ".").replaceAll("[^0-9.]", ""));
            } catch (NumberFormatException ignored) {
                return Double.NaN;
            }
        }
        return Double.NaN;
    }

    private static JSONObject toHit(JSONObject item, JSONObject watch, double price, double sellPrice) throws Exception {
        String id = item.optString("id");
        String url = item.optString("url", "");
        if (url.isEmpty()) url = BASE + "/items/" + id;
        else if (url.startsWith("/")) url = BASE + url;

        String photo = "";
        JSONObject photoObj = item.optJSONObject("photo");
        if (photoObj != null) photo = photoObj.optString("url", "");

        JSONObject hit = new JSONObject();
        hit.put("itemId", id);
        hit.put("watchId", watch.optString("id"));
        hit.put("query", watch.optString("query"));
        hit.put("title", item.optString("title", "Vinted-annons"));
        hit.put("brand", item.optString("brand_title", ""));
        hit.put("size", item.optString("size_title", ""));
        hit.put("url", url);
        hit.put("photo", photo);
        if (!Double.isNaN(price)) hit.put("price", price);
        if (!Double.isNaN(sellPrice)) hit.put("sellPrice", sellPrice);
        hit.put("foundAt", System.currentTimeMillis());
        return hit;
    }

    private static JSONArray prepend(JSONArray arr, JSONObject first) throws Exception {
        JSONArray out = new JSONArray();
        out.put(first);
        for (int i = 0; i < arr.length(); i++) out.put(arr.get(i));
        return out;
    }

    /** Samma formel som src/profit.ts (Vinted-frakt antas 49 kr). */
    static long estimateProfit(double buy, double sell) {
        double cost = buy + 49 + 8 + buy * 0.05;
        double fee = Math.min(sell * 0.10, 200);
        return Math.round(sell - fee - cost);
    }

    // ---------------------------------------------------------- notifications

    private void createChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        NotificationChannel status = new NotificationChannel(
                CHANNEL_STATUS, "Bevakning pågår", NotificationManager.IMPORTANCE_LOW);
        status.setDescription("Visas medan Resell Radar bevakar Vinted");
        NotificationChannel hits = new NotificationChannel(
                CHANNEL_HITS, "Nya fynd på Vinted", NotificationManager.IMPORTANCE_HIGH);
        hits.setDescription("Avisering när en ny annons matchar en bevakning");
        hits.enableVibration(true);
        nm.createNotificationChannel(status);
        nm.createNotificationChannel(hits);
    }

    private android.app.Notification statusNotification(String text) {
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openPi = PendingIntent.getActivity(this, 0, open,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        Intent stop = new Intent(this, VintedWatchService.class).setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(this, 1, stop,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        return new NotificationCompat.Builder(this, CHANNEL_STATUS)
                .setSmallIcon(android.R.drawable.ic_menu_search)
                .setContentTitle("Bevakar Vinted")
                .setContentText(text)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(openPi)
                .addAction(0, "Stoppa", stopPi)
                .build();
    }

    private void startInForeground(android.app.Notification n) {
        int type = 0;
        if (Build.VERSION.SDK_INT >= 34) {
            type = ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE;
        }
        ServiceCompat.startForeground(this, STATUS_NOTIFICATION_ID, n, type);
    }

    private void stopForegroundCompat() {
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
    }

    private void updateStatus(String text) {
        NotificationManagerCompat nm = NotificationManagerCompat.from(this);
        if (!nm.areNotificationsEnabled()) return;
        try {
            nm.notify(STATUS_NOTIFICATION_ID, statusNotification(text));
        } catch (SecurityException ignored) {
            // aviseringar ej tillåtna
        }
    }

    private void notifyHit(JSONObject hit) {
        NotificationManagerCompat nm = NotificationManagerCompat.from(this);
        if (!nm.areNotificationsEnabled()) return;

        String url = hit.optString("url");
        Intent view = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        view.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        int notifId = hit.optString("itemId").hashCode();
        PendingIntent pi = PendingIntent.getActivity(this, notifId, view,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        StringBuilder text = new StringBuilder();
        if (hit.has("price")) text.append(Math.round(hit.optDouble("price"))).append(" kr");
        String size = hit.optString("size");
        if (!size.isEmpty()) text.append(" · ").append(size);
        if (hit.has("price") && hit.has("sellPrice")) {
            long profit = estimateProfit(hit.optDouble("price"), hit.optDouble("sellPrice"));
            text.append(" · ≈ ").append(profit >= 0 ? "+" : "").append(profit).append(" kr vinst");
        }

        android.app.Notification n = new NotificationCompat.Builder(this, CHANNEL_HITS)
                .setSmallIcon(android.R.drawable.star_on)
                .setContentTitle("Nytt fynd: " + hit.optString("title"))
                .setContentText(text.toString())
                .setSubText(hit.optString("query"))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_RECOMMENDATION)
                .setAutoCancel(true)
                .setContentIntent(pi)
                .build();
        try {
            nm.notify(notifId, n);
        } catch (SecurityException ignored) {
            // aviseringar ej tillåtna
        }
    }

    private void acquireWakeLock() {
        // Håller processorn vaken så att kollarna sker i tid även när skärmen är släckt.
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ResellRadar:VintedWatch");
        wakeLock.setReferenceCounted(false);
        wakeLock.acquire();
    }
}
