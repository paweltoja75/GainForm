package pl.gainform.backup;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** Cotygodniowa kopia przy zamkniętej aplikacji. */
public class BackupJob extends JobService {
    @Override
    public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            try { if (Backups.run(this, true)) Backups.warn(this); } catch (Rotation.Exists ignored) { /* ta minuta ma już kopię */ }
            jobFinished(params, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) { return false; }
}
