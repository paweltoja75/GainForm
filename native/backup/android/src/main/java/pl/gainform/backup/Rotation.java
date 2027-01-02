package pl.gainform.backup;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Pattern;

/** Kolejność zapisu kopii w folderze. Bez klas Androida, żeby dało się ją sprawdzić zwykłym testem (native/backup/test). */
final class Rotation {
    static final int KEEP = 5;
    private static final byte[] MAGIC = { 'G', 'F', 'B', 'A', 'C', 'K', 'U', 'P' };
    private static final Pattern NAME = Pattern.compile("gainform-\\d{4}-\\d{2}-\\d{2}-\\d{4}\\.backup");
    private static final Pattern TEMP = Pattern.compile("gainform-\\d{4}-\\d{2}-\\d{2}-\\d{4}\\.backup\\.tmp");

    static final class Entry {
        final String id, name;
        Entry(String id, String name) { this.id = id; this.name = name; }
    }

    interface Folder {
        List<Entry> list() throws IOException;
        /** Nowy pusty plik. Zwraca jego id. */
        String create(String name) throws IOException;
        void write(String id, byte[] data) throws IOException;
        /** Najwyżej max bajtów od początku pliku. */
        byte[] read(String id, int max) throws IOException;
        /** Zwraca id po zmianie nazwy. */
        String rename(String id, String name) throws IOException;
        void delete(String id) throws IOException;
    }

    /** Kopia z tej samej minuty już jest. To nie jest błąd kopii. */
    static final class Exists extends IOException {
        Exists() { super("Kopia z tej minuty już jest w folderze. Spróbuj za minutę."); }
    }

    private Rotation() {}

    static boolean isBackup(byte[] b) {
        return b != null && b.length > MAGIC.length && Arrays.equals(Arrays.copyOf(b, MAGIC.length), MAGIC);
    }

    /** Zapis pod nazwą tymczasową, odczyt i porównanie, zmiana nazwy, ponowny odczyt. Dopiero potem sprzątanie najstarszych. */
    static void save(Folder f, byte[] data, String name) throws IOException {
        if (!NAME.matcher(name).matches() || !isBackup(data)) throw new IOException("Kopia nie przeszła sprawdzenia.");
        for (Entry e : f.list()) if (e.name.equals(name)) throw new Exists();
        String id = f.create(name + ".tmp");
        try {
            f.write(id, data);
            check(f, id, data);
            id = f.rename(id, name);
            check(f, id, data);
            boolean there = false;
            for (Entry e : f.list()) there |= e.name.equals(name);
            if (!there) throw new IOException("Folder nie pozwolił zmienić nazwy pliku.");
        } catch (IOException | RuntimeException e) {
            try { f.delete(id); } catch (IOException | RuntimeException ignored) { /* zostanie plik .tmp, sprzątnie go następna kopia */ }
            throw e;
        }
        // Nowa kopia jest już bezpieczna, więc nieudane sprzątanie nie robi z niej błędu.
        try { clean(f, name); } catch (IOException | RuntimeException ignored) { /* spróbuje następnym razem */ }
    }

    private static void check(Folder f, String id, byte[] data) throws IOException {
        if (!Arrays.equals(f.read(id, data.length + 1), data)) throw new IOException("Zapisany plik różni się od kopii.");
    }

    /** Usuwa tylko pliki o nazwie kopii i z jej znacznikiem w środku oraz własne niedokończone pliki. */
    private static void clean(Folder f, String fresh) throws IOException {
        List<Entry> own = new ArrayList<>();
        for (Entry e : f.list()) {
            if (TEMP.matcher(e.name).matches()) f.delete(e.id);
            else if (!e.name.equals(fresh) && NAME.matcher(e.name).matches() && isBackup(f.read(e.id, 64))) own.add(e);
        }
        own.sort((a, b) -> b.name.compareTo(a.name)); // data jest w nazwie
        for (int i = KEEP - 1; i < own.size(); i++) f.delete(own.get(i).id);
    }
}
