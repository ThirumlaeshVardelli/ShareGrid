package org.sharegrid.identity;

import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.*;
import com.nimbusds.jwt.*;
import jakarta.servlet.http.*;
import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.text.ParseException;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class Sessions {
    record User(UUID id, String role) {}
    record Ticket(UUID session, UUID owner, UUID nonce) {}
    private final JdbcTemplate db;
    private final byte[] secret;
    private final boolean secure;
    private final int lifetime;

    Sessions(JdbcTemplate db, @Value("${sharegrid.secret}") String key,
            @Value("${sharegrid.secure}") boolean secure, @Value("${sharegrid.access-seconds}") int lifetime) {
        this.db = db;
        this.secret = key.getBytes(StandardCharsets.UTF_8);
        if (secret.length < 32) throw new IllegalArgumentException("JWT_SECRET needs at least 32 bytes");
        this.secure = secure;
        this.lifetime = lifetime;
    }

    User authenticate(HttpServletRequest req) {
        var t = read(req, "access");
        if (t == null) return null;
        return db.query("""
                select role from accounts a join sessions s on a.id=s.owner_id
                where s.id=? and a.id=? and s.expires_at>now() and a.verified
                """, (rs,n) -> new User(t.owner(),rs.getString(1)), t.session(),t.owner())
            .stream().findFirst().orElse(null);
    }

    void start(UUID owner, HttpServletResponse res) {
        var t = new Ticket(UUID.randomUUID(),owner,UUID.randomUUID());
        var end = Instant.now().plus(Duration.ofDays(14));
        db.update("insert into sessions values(?,?,?,?)", t.session(),owner,t.nonce(),Timestamp.from(end));
        issue(t,end,res);
    }

    @Transactional
    public boolean refresh(HttpServletRequest req,HttpServletResponse res) {
        var old = read(req,"refresh");
        if (old == null) return false;
        var next = new Ticket(old.session(),old.owner(),UUID.randomUUID());
        var ends = db.query("""
            update sessions set refresh_id=? where id=? and owner_id=? and refresh_id=? and expires_at>now()
            returning expires_at
            """,(rs,n)->rs.getTimestamp(1).toInstant(),next.nonce(),old.session(),old.owner(),old.nonce());
        if (ends.isEmpty()) {
            db.update("delete from sessions where id=?",old.session());
            return false;
        }
        issue(next,ends.getFirst(),res);
        return true;
    }

    void logout(HttpServletRequest req,HttpServletResponse res) {
        for (String type : List.of("access","refresh")) {
            var t = read(req,type);
            if (t != null) db.update("delete from sessions where id=?",t.session());
            cookie(res,type,"",0);
        }
    }

    private void issue(Ticket t,Instant end,HttpServletResponse res) {
        var now = Instant.now();
        for (String type : List.of("access","refresh")) {
            Instant expiry = type.equals("access") ? now.plusSeconds(lifetime) : end;
            var claims = new JWTClaimsSet.Builder().issuer("sharegrid").audience("sharegrid-api")
                .subject(t.owner().toString()).claim("sid",t.session().toString()).claim("use",type)
                .jwtID((type.equals("access") ? UUID.randomUUID() : t.nonce()).toString())
                .issueTime(Date.from(now)).expirationTime(Date.from(expiry)).build();
            var jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256),claims);
            try {
                jwt.sign(new MACSigner(secret));
            } catch (JOSEException ex) { throw new IllegalStateException(ex); }
            cookie(res,type,jwt.serialize(),Duration.between(now,expiry).toSeconds());
        }
    }

    private Ticket read(HttpServletRequest req,String type) {
        if (req.getCookies()==null) return null;
        for (Cookie c : req.getCookies()) {
            if (!c.getName().equals("sg_"+type)) continue;
            try {
                var jwt = SignedJWT.parse(c.getValue());
                if (!JWSAlgorithm.HS256.equals(jwt.getHeader().getAlgorithm())
                        || !jwt.verify(new MACVerifier(secret))) return null;
                var claims = jwt.getJWTClaimsSet();
                if (!"sharegrid".equals(claims.getIssuer()) || !claims.getAudience().contains("sharegrid-api")
                        || !type.equals(claims.getStringClaim("use"))
                        || !claims.getExpirationTime().after(new Date())) return null;
                return new Ticket(UUID.fromString(claims.getStringClaim("sid")),
                    UUID.fromString(claims.getSubject()),UUID.fromString(claims.getJWTID()));
            } catch (ParseException | JOSEException | IllegalArgumentException e) { return null; }
        }
        return null;
    }

    private void cookie(HttpServletResponse res,String type,String value,long age) {
        res.addHeader("Set-Cookie",ResponseCookie.from("sg_"+type,value).path("/")
            .httpOnly(true).secure(secure).sameSite("Lax").maxAge(age).build().toString());
    }
}