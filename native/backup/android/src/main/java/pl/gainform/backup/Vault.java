package pl.gainform.backup;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Klucz kopii leży zaszyfrowany kluczem z Android Keystore, którego nie da się wynieść z telefonu. */
final class Vault {
    private static final String STORE = "AndroidKeyStore", ALIAS = "gainform_backup", MODE = "AES/GCM/NoPadding";

    private Vault() {}

    private static KeyStore store() throws Exception {
        KeyStore ks = KeyStore.getInstance(STORE);
        ks.load(null);
        return ks;
    }

    static String seal(String secret) throws Exception {
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, STORE);
        g.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());
        Cipher c = Cipher.getInstance(MODE);
        c.init(Cipher.ENCRYPT_MODE, g.generateKey());
        return Base64.encodeToString(c.getIV(), Base64.NO_WRAP) + "." + Base64.encodeToString(c.doFinal(secret.getBytes("UTF-8")), Base64.NO_WRAP);
    }

    static String open(String sealed) throws Exception {
        SecretKey k = (SecretKey) store().getKey(ALIAS, null);
        if (k == null) throw new GeneralSecurityException("brak klucza");
        String[] p = sealed.split("\\.");
        Cipher c = Cipher.getInstance(MODE);
        c.init(Cipher.DECRYPT_MODE, k, new GCMParameterSpec(128, Base64.decode(p[0], Base64.NO_WRAP)));
        return new String(c.doFinal(Base64.decode(p[1], Base64.NO_WRAP)), "UTF-8");
    }

    static void clear() {
        try { store().deleteEntry(ALIAS); } catch (Exception ignored) { /* nie było klucza */ }
    }
}
