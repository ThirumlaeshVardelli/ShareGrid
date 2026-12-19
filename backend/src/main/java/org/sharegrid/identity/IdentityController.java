package org.sharegrid.identity;

import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/auth")
class IdentityController {
    private final JdbcTemplate db;
    private final PasswordEncoder passwords;
    private final Sessions sessions;
    private final MailSender mail;
    private final String dummy;
    private final IdentityLimits limits;
    @Value("${sharegrid.sender}") String sender;
    @Value("${sharegrid.origin}") String origin;

    IdentityController(JdbcTemplate db,PasswordEncoder passwords,Sessions sessions,MailSender mail,IdentityLimits limits) {
        this.limits=limits;
        this.db=db;
        this.passwords=passwords;
        this.sessions=sessions;
        this.mail=mail;
        dummy=passwords.encode(UUID.randomUUID().toString());
    }

    enum PublicRole { INDIVIDUAL_DONOR, RECIPIENT, VOLUNTEER, BUSINESS_DONOR, INSTITUTION_MANAGER }
    record Registration(@NotBlank @Email @Size(max=254) String email,
        @NotBlank @Size(min=12,max=128) String password,@NotBlank @Size(max=80) String name,
        @NotNull PublicRole role,@Size(max=120) String institution,@Size(max=500) String evidence) {}
    record Login(@NotBlank @Email @Size(max=254) String email,@NotBlank @Size(max=128) String password) {}
    record Address(@NotBlank @Email @Size(max=254) String email) {}
    record Code(@NotBlank @Size(max=100) String token) {}
    record Reset(@NotBlank @Size(max=100) String token,@NotBlank @Size(min=12,max=128) String password) {}

    @PostMapping("/register")
    @Transactional
    public void register(@Valid @RequestBody Registration body) {
        String email=body.email().toLowerCase(Locale.ROOT);
        limits.count(email,"register",5);
        UUID owner=UUID.randomUUID();
        if (body.role()==PublicRole.INSTITUTION_MANAGER && (body.institution()==null ||
            body.institution().isBlank() || body.evidence()==null || body.evidence().isBlank()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        int created=db.update("""
            insert into accounts(id,email,display_name,role,password_hash) values(?,?,?,?,?)
            on conflict(email) do nothing
            """,owner,email,body.name().trim(),body.role().name(),passwords.encode(body.password()));
        if (created==0) throw new ResponseStatusException(HttpStatus.CONFLICT);
        if (body.role()==PublicRole.INSTITUTION_MANAGER)
            db.update("insert into institutions(id,manager,name,evidence) values(?,?,?,?)",
                UUID.randomUUID(),owner,body.institution().trim(),body.evidence().trim());
        send(owner,email,"verify");
    }

    @PostMapping("/login")
    @Transactional
    public void login(@Valid @RequestBody Login body,HttpServletResponse res) {
        limits.count(body.email().toLowerCase(Locale.ROOT),"login",15);
        var rows=db.queryForList("select id,password_hash,verified from accounts where email=? for update",
            body.email().toLowerCase(Locale.ROOT));
        var row=rows.isEmpty()?Map.<String,Object>of():rows.getFirst();
        if (!passwords.matches(body.password(),(String)row.getOrDefault("password_hash",dummy)) || rows.isEmpty())
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if (!Boolean.TRUE.equals(row.get("verified"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        sessions.start((UUID)row.get("id"),res);
    }

    @PostMapping("/refresh")
    void refresh(HttpServletRequest req,HttpServletResponse res) {
        if (!sessions.refresh(req,res)) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }

    @PostMapping("/logout")
    void logout(HttpServletRequest req,HttpServletResponse res) { sessions.logout(req,res); }

    @PostMapping("/forgot")
    @Transactional
    public void forgot(@Valid @RequestBody Address body) { requestLink(body.email(),true); }

    @PostMapping("/resend")
    @Transactional
    public void resend(@Valid @RequestBody Address body) { requestLink(body.email(),false); }

    private void requestLink(String raw,boolean verified) {
        String email=raw.toLowerCase(Locale.ROOT);
        limits.count(email,"mail",4);
        db.queryForList("select id from accounts where email=? and verified=?",UUID.class,email,verified)
            .forEach(owner->send(owner,email,verified?"reset":"verify"));
    }

    private void send(UUID owner,String email,String purpose) {
        String token=UUID.randomUUID().toString()+UUID.randomUUID();
        db.update("""
            insert into email_actions values(?,?,?,now()+interval '30 minutes')
            on conflict(owner_id,purpose) do update set digest=excluded.digest,expires_at=excluded.expires_at
            """,digest(token),owner,purpose);
        var message=new SimpleMailMessage();
        message.setFrom(sender);
        message.setTo(email);
        message.setSubject(purpose.equals("verify")?"Verify your ShareGrid account":"Reset your ShareGrid password");
        message.setText("This link expires in 30 minutes. If you did not request it, ignore this message.\n\n"
            +origin+"/auth/"+purpose+"#"+token);
        try { mail.send(message); }
        catch (MailException ex) { throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE); }
    }

    private String digest(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) { throw new IllegalStateException(ex); }
    }

    private UUID consume(String token,String purpose) {
        return db.queryForList("""
            delete from email_actions where digest=? and purpose=? and expires_at>now() returning owner_id
            """,UUID.class,digest(token),purpose).stream().findFirst()
            .orElseThrow(()->new ResponseStatusException(HttpStatus.BAD_REQUEST));
    }

    @PostMapping("/verify")
    @Transactional
    public void verify(@Valid @RequestBody Code body) {
        db.update("update accounts set verified=true where id=?",consume(body.token(),"verify"));
    }

    @PostMapping("/reset")
    @Transactional
    public void reset(@Valid @RequestBody Reset body) {
        var owner=consume(body.token(),"reset");
        db.update("update accounts set password_hash=? where id=?",passwords.encode(body.password()),owner);
        db.update("delete from sessions where owner_id=?",owner);
    }
}