package pl.gainform.backup;

import android.content.ContentResolver;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import java.io.ByteArrayOutputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

/** Folder wybrany w systemowym oknie Androida. Aplikacja widzi tylko ten jeden folder. */
final class TreeFolder implements Rotation.Folder {
    private final ContentResolver cr;
    private final Uri tree;
    private final String root;

    TreeFolder(Context c, Uri tree) {
        cr = c.getContentResolver();
        this.tree = tree;
        root = DocumentsContract.getTreeDocumentId(tree);
    }

    private Uri doc(String id) { return DocumentsContract.buildDocumentUriUsingTree(tree, id); }

    @Override
    public List<Rotation.Entry> list() throws IOException {
        List<Rotation.Entry> out = new ArrayList<>();
        Uri kids = DocumentsContract.buildChildDocumentsUriUsingTree(tree, root);
        try (Cursor q = cr.query(kids, new String[] { Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_MIME_TYPE }, null, null, null)) {
            if (q == null) throw new IOException("Folder nie odpowiada.");
            while (q.moveToNext()) if (q.getString(1) != null && !Document.MIME_TYPE_DIR.equals(q.getString(2))) out.add(new Rotation.Entry(q.getString(0), q.getString(1)));
        }
        return out;
    }

    @Override
    public String create(String name) throws IOException {
        Uri u = DocumentsContract.createDocument(cr, doc(root), "application/octet-stream", name);
        if (u == null) throw new IOException("Folder nie pozwolił utworzyć pliku.");
        return DocumentsContract.getDocumentId(u);
    }

    @Override
    public void write(String id, byte[] data) throws IOException {
        try (ParcelFileDescriptor fd = cr.openFileDescriptor(doc(id), "wt")) {
            if (fd == null) throw new IOException("Folder nie pozwolił zapisać pliku.");
            try (FileOutputStream o = new FileOutputStream(fd.getFileDescriptor())) {
                o.write(data);
                o.getFD().sync(); // na karcie, a nie tylko w pamięci podręcznej
            }
        }
    }

    @Override
    public byte[] read(String id, int max) throws IOException {
        try (InputStream in = cr.openInputStream(doc(id))) {
            if (in == null) throw new IOException("Nie da się odczytać pliku.");
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            int n;
            while (out.size() < max && (n = in.read(buf, 0, Math.min(buf.length, max - out.size()))) > 0) out.write(buf, 0, n);
            return out.toByteArray();
        }
    }

    @Override
    public String rename(String id, String name) throws IOException {
        Uri u = DocumentsContract.renameDocument(cr, doc(id), name);
        return u == null ? id : DocumentsContract.getDocumentId(u);
    }

    @Override
    public void delete(String id) throws IOException { DocumentsContract.deleteDocument(cr, doc(id)); }
}
