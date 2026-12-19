package org.sharegrid.identity;

import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.HexFormat;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@Service
class IdentityLimits {
    private final JdbcTemplate db;
    IdentityLimits(JdbcTemplate db) { this.db = db; }

    // Failed authentication rolls back its own transaction, but must still count.
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void count(String email, String action, int limit) {
        String bucket;
        try {
            bucket = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest((action + ":" + email).getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
        db.update("delete from identity_limits where expires_at <= now()");
        int updated = db.update("""
            insert into identity_limits values(?,1,now()+interval '10 minutes')
            on conflict(bucket) do update set attempts=identity_limits.attempts+1
            where identity_limits.attempts < ?
            """, bucket,limit);
        if (updated == 0) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
    }
}