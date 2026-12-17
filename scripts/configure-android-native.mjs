import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const ANDROID_APP_DIR = path.join(ROOT_DIR, 'android', 'app');
const ANDROID_MAIN_DIR = path.join(ANDROID_APP_DIR, 'src', 'main');
const JAVA_PKG_DIR = path.join(ANDROID_MAIN_DIR, 'java', 'hu', 'earful', 'podcast');
const LEGACY_JAVA_DIR = path.join(ANDROID_MAIN_DIR, 'java', 'hu', 'hangter');
const MANIFEST_PATH = path.join(ANDROID_MAIN_DIR, 'AndroidManifest.xml');
const BUILD_GRADLE_PATH = path.join(ANDROID_APP_DIR, 'build.gradle');

if (!fs.existsSync(ANDROID_MAIN_DIR)) {
  console.log('Android mappa még nem létezik, natív konfiguráció kihagyva.');
  process.exit(0);
}

// Clean up any legacy hu.hangter Java package directory if present
if (fs.existsSync(LEGACY_JAVA_DIR)) {
  fs.rmSync(LEGACY_JAVA_DIR, { recursive: true, force: true });
}

// Ensure build.gradle uses hu.earful.podcast if android/ was generated earlier
if (fs.existsSync(BUILD_GRADLE_PATH)) {
  let gradle = fs.readFileSync(BUILD_GRADLE_PATH, 'utf-8');
  if (gradle.includes('hu.hangter.podcast')) {
    gradle = gradle.replace(/hu\.hangter\.podcast/g, 'hu.earful.podcast');
    fs.writeFileSync(BUILD_GRADLE_PATH, gradle, 'utf-8');
  }
}

fs.mkdirSync(JAVA_PKG_DIR, { recursive: true });

// 1. MediaPlaybackService.java — Low-power Foreground Service with Notification.MediaStyle controls
const serviceJava = `package hu.earful.podcast;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.BitmapFactory;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

public class MediaPlaybackService extends Service {
    public static final String CHANNEL_ID = "earful_playback_channel";
    public static final int NOTIFICATION_ID = 4101;
    private static final String ACTION_PLAY_PAUSE = "hu.earful.podcast.ACTION_PLAY_PAUSE";
    private static final String ACTION_REWIND = "hu.earful.podcast.ACTION_REWIND";
    private static final String ACTION_FORWARD = "hu.earful.podcast.ACTION_FORWARD";
    private static final String ACTION_STOP = "STOP";
    private static final long WAKELOCK_SLICE_MS = 45 * 60 * 1000L;

    private PowerManager.WakeLock wakeLock;
    private MediaSession mediaSession;
    private String currentTitle = "Earful";
    private String currentArtist = "Podcast playback";
    private boolean currentPlaying = true;
    private long currentPositionMs = 0L;
    private long currentDurationMs = 0L;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Earful::AudioPlaybackWakeLock");
            wakeLock.setReferenceCounted(false);
        }

        mediaSession = new MediaSession(this, "EarfulMediaSession");
        mediaSession.setFlags(
            MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS
        );
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                EarfulNativePlugin.dispatchMediaAction("play", -1);
            }

            @Override
            public void onPause() {
                EarfulNativePlugin.dispatchMediaAction("pause", -1);
            }

            @Override
            public void onRewind() {
                EarfulNativePlugin.dispatchMediaAction("rewind", -1);
            }

            @Override
            public void onFastForward() {
                EarfulNativePlugin.dispatchMediaAction("forward", -1);
            }

            @Override
            public void onSkipToPrevious() {
                EarfulNativePlugin.dispatchMediaAction("rewind", -1);
            }

            @Override
            public void onSkipToNext() {
                EarfulNativePlugin.dispatchMediaAction("next", -1);
            }

            @Override
            public void onSeekTo(long pos) {
                EarfulNativePlugin.dispatchMediaAction("seekto", Math.max(0L, pos / 1000L));
            }

            @Override
            public void onStop() {
                EarfulNativePlugin.dispatchMediaAction("stop", -1);
            }
        });
        mediaSession.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_STOP.equals(action)) {
            releaseWakeLock();
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_PLAY_PAUSE.equals(action)) {
            EarfulNativePlugin.dispatchMediaAction(currentPlaying ? "pause" : "play", -1);
            currentPlaying = !currentPlaying;
            updateSessionAndNotification();
            return START_NOT_STICKY;
        }
        if (ACTION_REWIND.equals(action)) {
            EarfulNativePlugin.dispatchMediaAction("rewind", -1);
            return START_NOT_STICKY;
        }
        if (ACTION_FORWARD.equals(action)) {
            EarfulNativePlugin.dispatchMediaAction("forward", -1);
            return START_NOT_STICKY;
        }

        if (intent != null) {
            String title = intent.getStringExtra("title");
            String artist = intent.getStringExtra("artist");
            if (title != null && !title.isEmpty()) currentTitle = title;
            if (artist != null && !artist.isEmpty()) currentArtist = artist;
            currentPlaying = intent.getBooleanExtra("playing", true);
            currentPositionMs = Math.max(0L, intent.getLongExtra("positionSec", 0L) * 1000L);
            currentDurationMs = Math.max(0L, intent.getLongExtra("durationSec", 0L) * 1000L);
        }

        if (currentPlaying) {
            if (wakeLock != null && !wakeLock.isHeld()) {
                wakeLock.acquire(WAKELOCK_SLICE_MS);
            }
        } else {
            releaseWakeLock();
        }

        updateSessionAndNotification();
        return START_NOT_STICKY;
    }

    private PendingIntent buildActionIntent(String action, int requestCode) {
        Intent i = new Intent(this, MediaPlaybackService.class);
        i.setAction(action);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getService(this, requestCode, i, flags);
    }

    private void updateSessionAndNotification() {
        if (mediaSession != null) {
            MediaMetadata.Builder metaBuilder = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, currentTitle)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, currentArtist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, "Earful");
            if (currentDurationMs > 0) {
                metaBuilder.putLong(MediaMetadata.METADATA_KEY_DURATION, currentDurationMs);
            }
            mediaSession.setMetadata(metaBuilder.build());

            long actions = PlaybackState.ACTION_PLAY
                | PlaybackState.ACTION_PAUSE
                | PlaybackState.ACTION_PLAY_PAUSE
                | PlaybackState.ACTION_REWIND
                | PlaybackState.ACTION_FAST_FORWARD
                | PlaybackState.ACTION_SKIP_TO_NEXT
                | PlaybackState.ACTION_SKIP_TO_PREVIOUS
                | PlaybackState.ACTION_SEEK_TO
                | PlaybackState.ACTION_STOP;
            int state = currentPlaying ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED;
            PlaybackState pbState = new PlaybackState.Builder()
                .setActions(actions)
                .setState(state, currentPositionMs, currentPlaying ? 1.0f : 0.0f)
                .build();
            mediaSession.setPlaybackState(pbState);
        }

        Intent launchIntent = new Intent(this, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification.Action rewAction = new Notification.Action.Builder(
            android.R.drawable.ic_media_rew,
            "Rewind",
            buildActionIntent(ACTION_REWIND, 101)
        ).build();

        Notification.Action playPauseAction = new Notification.Action.Builder(
            currentPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
            currentPlaying ? "Pause" : "Play",
            buildActionIntent(ACTION_PLAY_PAUSE, 102)
        ).build();

        Notification.Action fwdAction = new Notification.Action.Builder(
            android.R.drawable.ic_media_ff,
            "Forward",
            buildActionIntent(ACTION_FORWARD, 103)
        ).build();

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, CHANNEL_ID)
            : new Notification.Builder(this);

        builder
            .setContentTitle(currentTitle)
            .setContentText(currentArtist)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setLargeIcon(BitmapFactory.decodeResource(getResources(), R.mipmap.ic_launcher))
            .setContentIntent(contentIntent)
            .setOngoing(currentPlaying)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setCategory(Notification.CATEGORY_TRANSPORT)
            .addAction(rewAction)
            .addAction(playPauseAction)
            .addAction(fwdAction);

        if (mediaSession != null) {
            builder.setStyle(
                new Notification.MediaStyle()
                    .setMediaSession(mediaSession.getSessionToken())
                    .setShowActionsInCompactView(0, 1, 2)
            );
        }

        Notification notification = builder.build();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        releaseWakeLock();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        releaseWakeLock();
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
            mediaSession = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Podcast Playback",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Media playback controls in the notification bar and lockscreen.");
            channel.setShowBadge(false);
            channel.enableVibration(false);
            channel.setSound(null, null);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }
}
`;

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'MediaPlaybackService.java'), serviceJava, 'utf-8');

// 2. EarfulNativePlugin.java — Capacitor Plugin for Battery Optimization, Storage Permission, OPML Picker, Downloads & Background Service
const pluginJava = `package hu.earful.podcast;

import android.Manifest;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Resources;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.PowerManager;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.view.Window;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

@CapacitorPlugin(
    name = "EarfulNative",
    permissions = {
        @Permission(
            alias = "storageMedia",
            strings = { Manifest.permission.READ_MEDIA_AUDIO }
        ),
        @Permission(
            alias = "storageLegacyRead",
            strings = { Manifest.permission.READ_EXTERNAL_STORAGE }
        ),
        @Permission(
            alias = "storageLegacy",
            strings = {
                Manifest.permission.READ_EXTERNAL_STORAGE,
                Manifest.permission.WRITE_EXTERNAL_STORAGE
            }
        )
    }
)
public class EarfulNativePlugin extends Plugin {
    private static WeakReference<EarfulNativePlugin> activePluginRef = new WeakReference<>(null);

    @Override
    public void load() {
        super.load();
        activePluginRef = new WeakReference<>(this);
    }

    public static void dispatchMediaAction(String action, long seekSec) {
        EarfulNativePlugin plugin = activePluginRef.get();
        if (plugin == null || plugin.getBridge() == null || plugin.getBridge().getWebView() == null) {
            return;
        }
        String safeAction = action == null ? "" : action.replaceAll("[^a-z_]", "");
        String js = "window.dispatchEvent(new CustomEvent('earful:media-action',{detail:{action:'"
            + safeAction
            + "',seekSec:"
            + seekSec
            + "}}));";
        plugin.getBridge().getWebView().post(() ->
            plugin.getBridge().getWebView().evaluateJavascript(js, null)
        );
    }

    @PluginMethod
    public void isIgnoringBatteryOptimizations(PluginCall call) {
        boolean granted = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Context ctx = getContext();
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                granted = pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
            }
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestIgnoreBatteryOptimizations(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Context ctx = getContext();
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isIgnoringBatteryOptimizations(ctx.getPackageName())) {
                try {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(intent);
                } catch (Exception e) {
                    Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(fallback);
                }
            }
        }
        JSObject ret = new JSObject();
        ret.put("requested", true);
        call.resolve(ret);
    }

    private boolean hasStoragePermission() {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= 33) {
            return ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_MEDIA_AUDIO)
                == PackageManager.PERMISSION_GRANTED;
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            return ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_EXTERNAL_STORAGE)
                == PackageManager.PERMISSION_GRANTED;
        } else {
            return ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_EXTERNAL_STORAGE)
                == PackageManager.PERMISSION_GRANTED
                && ContextCompat.checkSelfPermission(ctx, Manifest.permission.WRITE_EXTERNAL_STORAGE)
                == PackageManager.PERMISSION_GRANTED;
        }
    }

    @PluginMethod
    public void checkStoragePermission(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", hasStoragePermission());
        call.resolve(ret);
    }

    @PluginMethod
    public void requestStoragePermission(PluginCall call) {
        if (hasStoragePermission()) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }

        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissionForAlias("storageMedia", call, "storagePermissionCallback");
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            requestPermissionForAlias("storageLegacyRead", call, "storagePermissionCallback");
        } else {
            requestPermissionForAlias("storageLegacy", call, "storagePermissionCallback");
        }
    }

    @PermissionCallback
    private void storagePermissionCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", hasStoragePermission());
        call.resolve(ret);
    }

    @PluginMethod
    public void pickOpmlFile(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            // Use */* so Android Files / DocumentsUI never greys out .opml files due to missing MIME mapping
            intent.setType("*/*");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(call, intent, "pickOpmlCallback");
        } catch (Exception e) {
            call.reject("Could not open Android file picker: " + e.getMessage());
        }
    }

    @ActivityCallback
    private void pickOpmlCallback(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            JSObject ret = new JSObject();
            ret.put("picked", false);
            call.resolve(ret);
            return;
        }

        Uri uri = result.getData().getData();
        String filename = "subscriptions.opml";
        ContentResolver resolver = getContext().getContentResolver();

        try (Cursor cursor = resolver.query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (nameIdx >= 0) {
                    String name = cursor.getString(nameIdx);
                    if (name != null && !name.trim().isEmpty()) {
                        filename = name.trim();
                    }
                }
            }
        } catch (Exception ignored) {
            // Keep default filename
        }

        try (InputStream in = resolver.openInputStream(uri)) {
            if (in == null) {
                call.reject("Cannot open selected OPML file.");
                return;
            }
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int total = 0;
            int read;
            final int MAX_BYTES = 10 * 1024 * 1024;
            while ((read = in.read(buf)) != -1) {
                total += read;
                if (total > MAX_BYTES) {
                    call.reject("Selected file is too large.");
                    return;
                }
                out.write(buf, 0, read);
            }
            String content = new String(out.toByteArray(), StandardCharsets.UTF_8);
            if (content.startsWith("\\uFEFF")) {
                content = content.substring(1);
            }

            JSObject ret = new JSObject();
            ret.put("picked", true);
            ret.put("filename", filename);
            ret.put("content", content);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to read OPML file: " + e.getMessage());
        }
    }

    @PluginMethod
    public void saveFileToDownloads(PluginCall call) {
        String filename = call.getString("filename", "earful-subscriptions.opml");
        String content = call.getString("content", "");
        String mimeType = call.getString("mimeType", "text/xml");

        if (filename == null || filename.isEmpty()) {
            filename = "earful-subscriptions.opml";
        }
        if (content == null) {
            content = "";
        }

        try {
            byte[] bytes = content.getBytes(StandardCharsets.UTF_8);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentResolver resolver = getContext().getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, filename);
                values.put(MediaStore.Downloads.MIME_TYPE, mimeType);
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);

                Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    call.reject("Failed to create file in Downloads folder.");
                    return;
                }
                try (OutputStream out = resolver.openOutputStream(uri)) {
                    if (out != null) {
                        out.write(bytes);
                        out.flush();
                    }
                }
                JSObject ret = new JSObject();
                ret.put("saved", true);
                ret.put("location", "Download/" + filename);
                call.resolve(ret);
            } else {
                File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                if (!dir.exists()) {
                    dir.mkdirs();
                }
                File outFile = new File(dir, filename);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                    fos.flush();
                }
                JSObject ret = new JSObject();
                ret.put("saved", true);
                ret.put("location", outFile.getAbsolutePath());
                call.resolve(ret);
            }
        } catch (Exception e) {
            call.reject("File save error: " + e.getMessage());
        }
    }

    @PluginMethod
    public void setBackgroundPlayback(PluginCall call) {
        boolean active = Boolean.TRUE.equals(call.getBoolean("active", false));
        boolean playing = !Boolean.FALSE.equals(call.getBoolean("playing", true));
        String title = call.getString("title", "Earful");
        String artist = call.getString("artist", "");
        long positionSec = Math.max(0L, call.getInt("positionSec", 0));
        long durationSec = Math.max(0L, call.getInt("durationSec", 0));

        Context ctx = getContext();
        Intent serviceIntent = new Intent(ctx, MediaPlaybackService.class);
        if (active) {
            serviceIntent.putExtra("title", title);
            serviceIntent.putExtra("artist", artist);
            serviceIntent.putExtra("playing", playing);
            serviceIntent.putExtra("positionSec", positionSec);
            serviceIntent.putExtra("durationSec", durationSec);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(serviceIntent);
            } else {
                ctx.startService(serviceIntent);
            }
        } else {
            ctx.stopService(serviceIntent);
        }

        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void getSystemLocale(PluginCall call) {
        Locale locale = null;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                locale = Resources.getSystem().getConfiguration().getLocales().get(0);
                if (locale == null) {
                    locale = getContext().getResources().getConfiguration().getLocales().get(0);
                }
            } else {
                locale = Locale.getDefault();
            }
        } catch (Exception ignored) {
            // fallback below
        }
        if (locale == null) {
            locale = Locale.getDefault();
        }
        JSObject ret = new JSObject();
        ret.put("language", locale != null ? locale.getLanguage() : "en");
        ret.put("tag", locale != null ? locale.toLanguageTag() : "en");
        call.resolve(ret);
    }

    @PluginMethod
    public void setSystemBarStyle(PluginCall call) {
        final boolean isDark = !Boolean.FALSE.equals(call.getBoolean("isDark", true));
        final String bgHex = call.getString("backgroundColor", isDark ? "#0B0D12" : "#F8FAFC");
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> {
                try {
                    Window window = activity.getWindow();
                    int color = Color.parseColor(bgHex);
                    window.getDecorView().setBackgroundColor(color);
                    window.setStatusBarColor(color);
                    window.setNavigationBarColor(color);
                    WindowInsetsControllerCompat controller =
                        WindowCompat.getInsetsController(window, window.getDecorView());
                    if (controller != null) {
                        controller.setAppearanceLightStatusBars(!isDark);
                        controller.setAppearanceLightNavigationBars(!isDark);
                    }
                } catch (Exception ignored) {
                    // Ignore invalid color or detached window
                }
            });
        }
        call.resolve();
    }

    @PluginMethod
    public void exitApp(PluginCall call) {
        if (getActivity() != null) {
            getActivity().runOnUiThread(() -> getActivity().finish());
        }
        call.resolve();
    }
}
`;

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'EarfulNativePlugin.java'), pluginJava, 'utf-8');

// 3. Register EarfulNativePlugin, edge-to-edge WindowCompat for Capacitor SystemBars & Edge Back Navigation in MainActivity.java
const mainActivityPath = path.join(JAVA_PKG_DIR, 'MainActivity.java');
const mainActivityJava = `package hu.earful.podcast;

import android.graphics.Color;
import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(EarfulNativePlugin.class);
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        int bgColor = Color.parseColor("#0B0D12");
        getWindow().getDecorView().setBackgroundColor(bgColor);
        getWindow().setStatusBarColor(bgColor);
        getWindow().setNavigationBarColor(bgColor);

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().post(() ->
                        getBridge().getWebView().evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('earful:android-back'));",
                            null
                        )
                    );
                }
            }
        });
    }
}
`;
fs.writeFileSync(mainActivityPath, mainActivityJava, 'utf-8');

// 4. Patch AndroidManifest.xml with required permissions, legacy storage support & MediaPlaybackService
if (fs.existsSync(MANIFEST_PATH)) {
  let manifest = fs.readFileSync(MANIFEST_PATH, 'utf-8');
  if (manifest.includes('hu.hangter.podcast')) {
    manifest = manifest.replace(/hu\.hangter\.podcast/g, 'hu.earful.podcast');
  }

  const permissions = [
    '<uses-permission android:name="android.permission.INTERNET" />',
    '<uses-permission android:name="android.permission.WAKE_LOCK" />',
    '<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />',
    '<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />',
    '<uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />',
    '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
    '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />',
    '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />',
    '<uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />',
  ];

  for (const tag of permissions) {
    const nameMatch = tag.match(/android:name="([^"]+)"/);
    if (nameMatch && !manifest.includes(nameMatch[1])) {
      manifest = manifest.replace('<application', `    ${tag}\n\n    <application`);
    }
  }

  if (!manifest.includes('android:requestLegacyExternalStorage')) {
    manifest = manifest.replace(
      '<application',
      '<application\n        android:requestLegacyExternalStorage="true"'
    );
  }

  if (!manifest.includes('MediaPlaybackService')) {
    manifest = manifest.replace(
      '</application>',
      `        <service\n            android:name=".MediaPlaybackService"\n            android:enabled="true"\n            android:exported="false"\n            android:foregroundServiceType="mediaPlayback" />\n    </application>`
    );
  }

  fs.writeFileSync(MANIFEST_PATH, manifest, 'utf-8');
}

// 5. Configure Android Adaptive Icons (API 26+) & Mipmap Launcher Assets
const RES_DIR = path.join(ANDROID_MAIN_DIR, 'res');
const VALUES_DIR = path.join(RES_DIR, 'values');
const ANYDPI_DIR = path.join(RES_DIR, 'mipmap-anydpi-v26');

fs.mkdirSync(VALUES_DIR, { recursive: true });
fs.mkdirSync(ANYDPI_DIR, { recursive: true });

const iconSrc = path.join(ROOT_DIR, 'public', 'pwa-512x512.png');
const roundSrc = path.join(ROOT_DIR, 'public', 'pwa-maskable-512x512.png');
const fgSrc = fs.existsSync(path.join(ROOT_DIR, 'public', 'android-foreground-512x512.png'))
  ? path.join(ROOT_DIR, 'public', 'android-foreground-512x512.png')
  : roundSrc;

for (const density of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
  const mipmapDir = path.join(RES_DIR, `mipmap-${density}`);
  fs.mkdirSync(mipmapDir, { recursive: true });
  if (fs.existsSync(iconSrc)) {
    fs.copyFileSync(iconSrc, path.join(mipmapDir, 'ic_launcher.png'));
  }
  if (fs.existsSync(roundSrc)) {
    fs.copyFileSync(roundSrc, path.join(mipmapDir, 'ic_launcher_round.png'));
  }
  if (fs.existsSync(fgSrc)) {
    fs.copyFileSync(fgSrc, path.join(mipmapDir, 'ic_launcher_foreground.png'));
  }
}

fs.writeFileSync(
  path.join(VALUES_DIR, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#020408</color>
</resources>
`,
  'utf-8'
);

const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
fs.writeFileSync(path.join(ANYDPI_DIR, 'ic_launcher.xml'), adaptiveXml, 'utf-8');
fs.writeFileSync(path.join(ANYDPI_DIR, 'ic_launcher_round.xml'), adaptiveXml, 'utf-8');

fs.writeFileSync(
  path.join(VALUES_DIR, 'strings.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Earful</string>
    <string name="title_activity_main">Earful</string>
    <string name="package_name">hu.earful.podcast</string>
    <string name="custom_url_scheme">hu.earful.podcast</string>
</resources>
`,
  'utf-8'
);

console.log('Android natív Earful konfiguráció (alacsony fogyasztású háttér-lejátszás, tárhely, ikonok) beállítva.');
