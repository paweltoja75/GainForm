package pl.gainform.backup;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Properties;

@CapacitorPlugin(name = "Backup")
public class BackupPlugin extends Plugin {
    private static final int RW = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;

    @Override
    public void load() { Backups.schedule(getContext()); }

    private JSObject state() {
        Properties p = Backups.load(getContext());
        JSObject o = new JSObject();
        o.put("enabled", Backups.enabled(p));
        o.put("folder", Backups.folderName(p));
        o.put("folderOk", Backups.folderOk(getContext(), p));
        o.put("okAt", Backups.num(p, "okAt"));
        o.put("okName", p.getProperty("okName", ""));
        o.put("error", p.getProperty("error", ""));
        o.put("errorAt", Backups.num(p, "errorAt"));
        return o;
    }

    @PluginMethod
    public void status(PluginCall call) { call.resolve(state()); }

    /** Systemowe okno wyboru folderu. */
    @PluginMethod
    public void pickFolder(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(RW | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION).putExtra(Intent.EXTRA_LOCAL_ONLY, true);
        startActivityForResult(call, i, "picked");
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult r) {
        if (call == null) return;
        Uri u = r.getResultCode() == Activity.RESULT_OK && r.getData() != null ? r.getData().getData() : null;
        if (u == null) { call.resolve(state().put("picked", false)); return; }
        // Tylko pamięć telefonu i karta SD. Folder z aplikacji chmurowej wysyłałby kopię do internetu.
        if (!"com.android.externalstorage.documents".equals(u.getAuthority())) { call.reject("Wybierz folder w pamięci telefonu albo na karcie SD."); return; }
        try {
            String old = Backups.load(getContext()).getProperty("tree");
            getContext().getContentResolver().takePersistableUriPermission(u, RW);
            Backups.set(getContext(), "tree", u.toString());
            if (old != null && !old.equals(u.toString())) Backups.release(getContext(), Uri.parse(old));
            Backups.schedule(getContext());
            call.resolve(state().put("picked", true));
        } catch (Exception e) { call.reject("Nie udało się zapamiętać folderu."); }
    }

    /** Klucz wyliczony z hasła. Samo hasło tu nie trafia. */
    @PluginMethod
    public void setKey(PluginCall call) {
        try {
            Backups.set(getContext(), "key", Vault.seal(call.getString("key", "")), "salt", call.getString("salt", ""), "iterations", String.valueOf(call.getInt("iterations", 0)));
            Backups.schedule(getContext());
            call.resolve(state());
        } catch (Exception e) { call.reject("Telefon nie zapisał klucza kopii."); }
    }

    @PluginMethod
    public void getKey(PluginCall call) {
        Properties p = Backups.load(getContext());
        try {
            JSObject o = new JSObject();
            o.put("key", Vault.open(p.getProperty("key")));
            o.put("salt", p.getProperty("salt"));
            o.put("iterations", Backups.num(p, "iterations"));
            call.resolve(o);
        } catch (Exception e) { call.reject("Telefon utracił klucz kopii. Ustaw hasło jeszcze raz."); }
    }

    @PluginMethod
    public void stage(PluginCall call) {
        try {
            Backups.stage(getContext(), Base64.decode(call.getString("data", ""), Base64.NO_WRAP));
            call.resolve();
        } catch (Exception e) { call.reject("Brak miejsca w telefonie."); }
    }

    @PluginMethod
    public void fail(PluginCall call) {
        Backups.failed(getContext(), call.getString("reason", "Nie udało się przygotować kopii."));
        call.resolve(state());
    }

    @PluginMethod
    public void run(PluginCall call) {
        try {
            Backups.run(getContext(), Boolean.TRUE.equals(call.getBoolean("onlyIfDue", false)));
            call.resolve(state());
        } catch (Rotation.Exists e) { call.reject(e.getMessage(), "EXISTS"); }
    }

    @PluginMethod
    public void disable(PluginCall call) {
        Backups.disable(getContext());
        call.resolve(state());
    }
}
