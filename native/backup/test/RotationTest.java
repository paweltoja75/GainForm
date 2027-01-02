package pl.gainform.backup;

import java.io.IOException;
import java.util.*;

/** Uruchamia: npm test. Zwykła Java, bez Androida. */
public class RotationTest {
    static class Mem implements Rotation.Folder {
        final Map<String, byte[]> files = new TreeMap<>();
        String fail = "";
        public List<Rotation.Entry> list() { List<Rotation.Entry> l = new ArrayList<>(); for (String n : files.keySet()) l.add(new Rotation.Entry(n, n)); return l; }
        public String create(String n) { files.put(n, new byte[0]); return n; }
        public void write(String id, byte[] d) throws IOException {
            if (fail.equals("write")) { files.put(id, Arrays.copyOf(d, 9)); throw new IOException("ENOSPC"); }
            files.put(id, fail.equals("corrupt") ? Arrays.copyOf(d, d.length - 1) : d);
        }
        public byte[] read(String id, int max) { byte[] b = files.get(id); return b.length > max ? Arrays.copyOf(b, max) : b; }
        public String rename(String id, String n) throws IOException { if (fail.equals("rename")) throw new IOException("rename"); files.put(n, files.remove(id)); return n; }
        public void delete(String id) throws IOException { if (fail.equals("delete")) throw new IOException("delete"); files.remove(id); }
    }
    static byte[] copy(int i) { return ("GFBACKUP dane " + i).getBytes(); }
    static String name(int day) { return String.format("gainform-2027-01-%02d-1200.backup", day); }
    static void ok(boolean c, String m) { if (!c) throw new AssertionError(m); }

    public static void main(String[] a) throws Exception {
        Mem f = new Mem();
        byte[] foreign = "moje notatki".getBytes();
        f.files.put("gainform-2020-01-01-1200.backup", foreign); // nazwa jak nasza, treść obca
        f.files.put("zdjecie.jpg", foreign);
        f.files.put("gainform-2020-01-01-1200.backup.bak", copy(0));
        f.files.put("gainform-2026-12-01-1200.backup.tmp", copy(0)); // niedokończona z przerwanego zapisu
        for (int i = 1; i <= 5; i++) Rotation.save(f, copy(i), name(i));
        ok(f.files.containsKey(name(1)), "przy pięciu nic nie znika");
        ok(!f.files.containsKey("gainform-2026-12-01-1200.backup.tmp"), "niedokończony plik posprzątany");

        for (String bad : new String[] { "write", "corrupt", "rename" }) {
            Set<String> before = new TreeSet<>(f.files.keySet());
            f.fail = bad;
            boolean threw = false;
            try { Rotation.save(f, copy(6), name(6)); } catch (IOException e) { threw = true; }
            ok(threw && before.equals(f.files.keySet()), "błąd " + bad + " niczego nie usuwa i nie zostawia śmieci");
        }
        f.fail = "delete";
        Rotation.save(f, copy(6), name(6));
        ok(f.files.containsKey(name(6)) && f.files.containsKey(name(1)), "nieudane sprzątanie nie psuje nowej kopii");
        f.fail = "";
        Rotation.save(f, copy(7), name(7));
        ok(!f.files.containsKey(name(1)) && !f.files.containsKey(name(2)) && f.files.containsKey(name(3)), "zostaje pięć najnowszych");

        boolean exists = false;
        try { Rotation.save(f, copy(8), name(7)); } catch (Rotation.Exists e) { exists = true; }
        ok(exists && Arrays.equals(f.files.get(name(7)), copy(7)), "ta sama minuta nie nadpisuje kopii");

        Rotation.save(f, copy(9), "gainform-2026-06-01-1200.backup"); // zegar cofnięty
        ok(f.files.containsKey("gainform-2026-06-01-1200.backup"), "świeża kopia nigdy nie jest usuwana");
        ok(Arrays.equals(f.files.get("gainform-2020-01-01-1200.backup"), foreign) && f.files.containsKey("zdjecie.jpg") && f.files.containsKey("gainform-2020-01-01-1200.backup.bak"), "obce pliki nietknięte");
        ok(f.files.keySet().stream().filter(n -> n.endsWith(".backup")).count() == Rotation.KEEP + 1, "pięć kopii i jeden obcy plik");
        System.out.println("Kolejność zapisu i sprzątanie: OK");
    }
}
