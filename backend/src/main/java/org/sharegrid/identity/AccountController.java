package org.sharegrid.identity;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1")
class AccountController {
    private final JdbcTemplate db;
    AccountController(JdbcTemplate db) { this.db=db; }

    record Profile(@NotBlank @Size(max=80) String name) {}
    record Saved(@NotNull @Size(max=200) Set<@NotNull @Pattern(regexp="[a-zA-Z0-9_-]{1,100}") String> ids) {}
    record Evidence(@NotBlank @Size(max=500) String evidence) {}
    record Review(@NotNull Boolean approve) {}

    private UUID id(Principal user) { return UUID.fromString(user.getName()); }

    @GetMapping("/me")
    Map<String,Object> me(Principal user) {
        var owner=id(user);
        var profile=db.queryForMap("""
            select a.id,a.email,a.display_name as name,a.role,i.name as institution,i.status
            from accounts a left join institutions i on a.id=i.manager where a.id=?
            """,owner);
        profile.put("bookmarks",db.queryForList("select resource from bookmarks where owner_id=? order by resource",String.class,owner));
        return profile;
    }

    @PatchMapping("/me")
    void update(Principal user,@Valid @RequestBody Profile body) {
        db.update("update accounts set display_name=? where id=?",body.name().trim(),id(user));
    }

    @PutMapping("/bookmarks")
    @Transactional
    public void save(Principal user,@Valid @RequestBody Saved body) {
        var owner=id(user);
        db.queryForObject("select id from accounts where id=? for update",UUID.class,owner);
        db.update("delete from bookmarks where owner_id=?",owner);
        for (String resource:body.ids()) db.update("insert into bookmarks values(?,?)",owner,resource);
    }

    @PutMapping("/institution")
    void resubmit(Principal user,@Valid @RequestBody Evidence body) {
        if (db.update("""
            update institutions set status='PENDING',reviewer=null,reviewed_at=null,evidence=?
            where manager=? and status='REJECTED'
            """,body.evidence().trim(),id(user))==0) throw new ResponseStatusException(HttpStatus.CONFLICT);
    }

    @GetMapping("/admin/institutions")
    List<Map<String,Object>> pending() {
        return db.queryForList("""
            select i.id,i.name,i.evidence,a.email from institutions i join accounts a on a.id=i.manager
            where i.status='PENDING' and a.verified order by a.created_at limit 50
            """);
    }

    @PostMapping("/admin/institutions/{institution}")
    @Transactional
    public void review(Principal user,@PathVariable UUID institution,@Valid @RequestBody Review body) {
        var status=body.approve()?"APPROVED":"REJECTED";
        if (db.update("""
            update institutions set status=?,reviewer=?,reviewed_at=now()
            where id=? and status='PENDING' and manager in (select id from accounts where verified)
            """,status,id(user),institution)==0) throw new ResponseStatusException(HttpStatus.CONFLICT);
        db.update("""
            insert into institution_reviews(institution_id,reviewer,decision,evidence)
            select id,reviewer,status,evidence from institutions where id=?
            """,institution);
    }
}