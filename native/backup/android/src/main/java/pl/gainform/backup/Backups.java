package pl.gainform.backup;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.UriPermission;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.system.ErrnoException;
import android.system.OsConstants;
import android.util.AtomicFile;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.Properties;

/**
 * Ustawienia kopii i jej zapis. Aplikacja po każdej zmianie odkłada gotowy, zaszyfrowany plik w swojej pamięci, a tutaj trafia on do folderu:
 * po naciśnięciu przycisku albo raz w tygodniu, także przy zamkniętej aplikacji. Ta część nie zna hasła ani treści kopii.
 */
final class Backups {
    static final long WEEK = 7 * 24 * 3600_000L;
    private static final int JOB = 470117, NOTE = 470117;
    private static final String CHANNEL = "backup";

    private Backups() {}

    // noBackupFilesDir: folder, klucz i stan dotyczą tylko tego telefonu, więc nie idą też do systemowej kopii Google.
    private static File file(Context c, String name) { return new File(c.getNoBackupFilesDir(), name); }
    private static AtomicFile conf(Context c) { return new AtomicFile(file(c, "gainform-backup.properties")); }
    private static AtomicFile staged(Context c) { return new AtomicFile(file(c, "gainform-backup.staged")); }

    static synchronized Properties load(Context c) {
        Properties p = new Properties();
        try (FileInputStream in = conf(c).openRead()) { p.load(in); } catch (IOException ignored) { /* jeszcze nie ustawiono */ }
        return p;
    }

    private static void put(AtomicFile f, byte[] data) throws IOException {
        FileOutputStream o = f.startWrite();
        try { o.write(data); f.finishWrite(o); } catch (IOException e) { f.failWrite(o); throw e; }
    }

    private static void store(Context c, Properties p) throws IOException {
        java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
        p.store(b, null);
        put(conf(c), b.toByteArray());
    }

    static synchronized void set(Context c, String... kv) throws IOException {
        Properties p = load(c);
        for (int i = 0; i < kv.length; i += 2) { if (kv[i + 1] == null) p.remove(kv[i]); else p.setProperty(kv[i], kv[i + 1]); }
        store(c, p);
    }

    static boolean enabled(Properties p) { return p.containsKey("key") && p.containsKey("tree"); }

    static boolean folderOk(Context c, Properties p) {
        String t = p.getProperty("tree");
        if (t == null) return false;
        for (UriPermission u : c.getContentResolver().getPersistedUriPermissions()) if (u.isWritePermission() && u.getUri().toString().equals(t)) return true;
        return false;
    }

    /** „primary:Documents/GainForm” → „Documents/GainForm”. */
    static String folderName(Properties p) {
        String t = p.getProperty("tree");
        if (t == null) return "";
        String id = DocumentsContract.getTreeDocumentId(Uri.parse(t));
        return id.substring(id.indexOf(':') + 1);
    }

    static synchronized void stage(Context c, byte[] data) throws IOException {
        if (!enabled(load(c))) return;
        put(staged(c), data);
    }

    /** Nie ma z czego zrobić kopii: lepiej ostrzec, niż co tydzień zapisywać stare dane jako nowe. */
    static synchronized void failed(Context c, String msg) {
        staged(c).delete();
        try { set(c, "error", msg, "errorAt", String.valueOf(System.currentTimeMillis())); } catch (IOException ignored) { /* pełna pamięć */ }
    }

    static synchronized void disable(Context c) {
        staged(c).delete();
        conf(c).delete();
        Vault.clear();
        for (UriPermission u : c.getContentResolver().getPersistedUriPermissions()) release(c, u.getUri());
        c.getSystemService(JobScheduler.class).cancel(JOB);
        NotificationManagerCompat.from(c).cancel(NOTE);
    }

    static void release(Context c, Uri u) {
        try { c.getContentResolver().releasePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION); } catch (SecurityException ignored) { /* już cofnięte */ }
    }

    static boolean due(Properties p, long now) {
        long last = num(p, "okAt");
        return now - last >= WEEK || last > now; // zegar cofnięty: lepiej zrobić kopię za wcześnie
    }

    static long num(Properties p, String k) {
        try { return Long.parseLong(p.getProperty(k, "0")); } catch (NumberFormatException e) { return 0; }
    }

    /** Zwraca true, gdy kopia się nie udała. Powód i data są w ustawieniach. */
    static synchronized boolean run(Context c, boolean onlyIfDue) throws Rotation.Exists {
        Properties p = load(c);
        long now = System.currentTimeMillis();
        if (!enabled(p) || (onlyIfDue && !due(p, now))) return false;
        try {
            if (!folderOk(c, p)) throw new SecurityException();
            byte[] data;
            try { data = staged(c).readFully(); } catch (IOException e) { throw new IOException(p.getProperty("error", "Otwórz GainForm, żeby przygotować kopię.")); }
            String name = "gainform-" + new SimpleDateFormat("yyyy-MM-dd-HHmm", Locale.US).format(new Date(now)) + ".backup";
            Rotation.save(new TreeFolder(c, Uri.parse(p.getProperty("tree"))), data, name);
            set(c, "okAt", String.valueOf(now), "okName", name, "error", null, "errorAt", null);
            NotificationManagerCompat.from(c).cancel(NOTE);
            return false;
        } catch (Rotation.Exists e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            try { set(c, "error", reason(e), "errorAt", String.valueOf(now)); } catch (IOException ignored) { /* pełna pamięć */ }
            return true;
        }
    }

    private static String reason(Exception e) {
        for (Throwable t = e; t != null; t = t.getCause()) if (t instanceof ErrnoException && ((ErrnoException) t).errno == OsConstants.ENOSPC) return "Brak miejsca w telefonie.";
        if (String.valueOf(e.getMessage()).contains("ENOSPC")) return "Brak miejsca w telefonie.";
        // Android zgłasza usunięty folder jako IllegalArgumentException z FileNotFoundException w treści.
        if (e instanceof SecurityException || e instanceof FileNotFoundException || e instanceof IllegalArgumentException) return "Nie ma dostępu do folderu kopii. Wybierz go ponownie.";
        return e.getMessage() == null ? "Nie udało się zapisać pliku." : e.getMessage();
    }

    /** Dwa razy na dobę Android sprawdza, czy minął tydzień. Nieudana kopia jest dzięki temu ponawiana. Działa po restarcie telefonu. */
    static void schedule(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (!enabled(load(c)) || js.getPendingJob(JOB) != null) return;
        js.schedule(new JobInfo.Builder(JOB, new ComponentName(c, BackupJob.class)).setPeriodic(12 * 3600_000L).setPersisted(true).build());
    }

    static void warn(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Kopia zapasowa", NotificationManager.IMPORTANCE_DEFAULT));
        int icon = c.getResources().getIdentifier("ic_stat_setbook", "drawable", c.getPackageName());
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(icon != 0 ? icon : android.R.drawable.ic_dialog_info)
            .setColor(0xFFFF6A1A)
            .setContentTitle("Kopia zapasowa się nie udała")
            .setContentText(load(c).getProperty("error", ""))
            .setOnlyAlertOnce(true)
            .setAutoCancel(true);
        Intent open = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (open != null) b.setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        Notification n = b.build();
        try { NotificationManagerCompat.from(c).notify(NOTE, n); } catch (SecurityException ignored) { /* brak zgody: ostrzeżenie pokaże ekran Dziś */ }
    }
}
