package org.sharegrid.donations;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.constraints.*;
import java.io.IOException;
import java.security.*;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
class DonationService {
    record Draft(@NotBlank @Size(max=90) String title,
                 @NotBlank @Pattern(regexp="Food|Groceries|Books|Clothes|Furniture|Essentials") String category,
                 @NotBlank @Size(max=800) String description, @NotBlank @Size(max=200) String detail,
                 @NotBlank @Size(max=80) String area, @NotBlank @Size(max=300) String address,
                 @NotBlank @Size(max=120) String contact, @Min(1) @Max(1000000) int quantity,
                 @NotBlank @Pattern(regexp="items|kg|litres|meals|packs|sets|books") String unit,
                 boolean partial, boolean safe, @NotNull Instant available, @NotNull Instant pickup_end,
                 @NotNull Instant expiry, Instant prepared, @NotNull @Size(max=5) List<@NotNull UUID> images,
                 @Min(0) long version) {}

    record Change(@Min(1) long version, @NotBlank @Pattern(regexp="cancel|handover") String action,
                  @Min(0) @Max(1000000) int amount) {}

    private final JdbcTemplate db;
    private final ObjectMapper mapper;
    private final DonationImages images;
    DonationService(JdbcTemplate db,ObjectMapper mapper,DonationImages images) {
        this.db=db;
        this.mapper=mapper;
        this.images=images;
    }

    private ResponseStatusException invalid() { return new ResponseStatusException(HttpStatus.BAD_REQUEST); }
    private ResponseStatusException conflict() { return new ResponseStatusException(HttpStatus.CONFLICT); }

    // Concurrent retries block on the command key until the first transaction commits or rolls back.
    private UUID replay(UUID actor, UUID key, UUID target, UUID result, Object body, List<MultipartFile> files) {
        byte[] hash;
        try {
            var digest = MessageDigest.getInstance("SHA-256");
            digest.update(mapper.writeValueAsBytes(Arrays.asList(target,body)));
            for (var file:files) {
                digest.update(mapper.writeValueAsBytes(file.getContentType()));
                digest.update(MessageDigest.getInstance("SHA-256").digest(file.getBytes()));
            }
            hash=digest.digest();
        } catch (IOException | NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
        if (db.update("insert into donation_commands values(?,?,?,?) on conflict do nothing",
                actor,key,hash,result)==1) return null;
        var original=db.queryForMap("select donation,fingerprint from donation_commands where actor=? and request_id=?",actor,key);
        if (!Arrays.equals(hash,(byte[])original.get("fingerprint"))) throw conflict();
        return (UUID)original.get("donation");
    }

    private Map<String,Object> owned(UUID actor,UUID id,long version) {
        var row=db.queryForList("""
            select version,distributed,quantity,partial,category,unit,prepared,expiry,
                   status='ACTIVE' and pickup_end>clock_timestamp() as active,
                   available<=clock_timestamp() as ready
            from donations where owner_id=? and id=? for update
            """,actor,id).stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!(boolean)row.get("active") || (long)row.get("version")!=version) throw conflict();
        return row;
    }

    @Transactional
    public UUID save(UUID actor,UUID key,UUID target,Draft d,List<MultipartFile> files) {
        if (files.size()+d.images.size()>5) throw invalid();
        UUID id=target==null?UUID.randomUUID():target;
        var previous=replay(actor,key,target,id,d,files);
        if (previous!=null) return previous;
        var now=Instant.now();
        if ((Set.of("Food","Groceries").contains(d.category) && !d.safe) ||
            !d.pickup_end.isAfter(now) || !d.available.isBefore(d.pickup_end) ||
            d.pickup_end.isAfter(d.expiry) || d.category.equals("Food")!=(d.prepared!=null) ||
            (d.prepared!=null && (d.prepared.isAfter(now) || d.prepared.isAfter(d.available)))) throw invalid();

        if (target==null) {
            if (d.version!=0) throw invalid();
            db.update("""
                insert into donations(id,owner_id,title,category,description,detail,area,quantity,unit,
                   partial,available,pickup_end,expiry,prepared) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                """,id,actor,d.title,d.category,d.description,d.detail,d.area,d.quantity,d.unit,d.partial,
                Timestamp.from(d.available),Timestamp.from(d.pickup_end),Timestamp.from(d.expiry),
                d.prepared==null?null:Timestamp.from(d.prepared));
        } else {
            var row=owned(actor,id,d.version);
            int distributed=(int)row.get("distributed");
            if (d.prepared!=null && d.expiry.isAfter(((Timestamp)row.get("expiry")).toInstant())) throw invalid();
            if (!row.get("category").equals(d.category) || d.quantity<=distributed ||
                (distributed>0 && (!d.partial || !row.get("unit").equals(d.unit)))) throw invalid();
            if (db.update("""
                update donations set title=?,description=?,detail=?,area=?,quantity=?,unit=?,partial=?,
                  available=?,pickup_end=?,expiry=?,prepared=?,version=version+1
                where id=? and version=? and pickup_end>clock_timestamp()
                """,d.title,d.description,d.detail,d.area,d.quantity,d.unit,d.partial,Timestamp.from(d.available),
                Timestamp.from(d.pickup_end),Timestamp.from(d.expiry),d.prepared==null?null:Timestamp.from(d.prepared),
                id,d.version)!=1) throw conflict();
        }
        images.replace(id,d.images,files);
        db.update("""
            insert into pickup_details values(?,?,?) on conflict(donation)
            do update set address=excluded.address,contact=excluded.contact
            """,id,d.address,d.contact);
        log(id,actor,target==null?"Published":"Edited");
        return id;
    }

    @Transactional
    public UUID change(UUID actor,UUID key,UUID id,Change c) {
        var previous=replay(actor,key,id,id,c,List.of());
        if (previous!=null) return previous;
        var row=owned(actor,id,c.version);
        int left=(int)row.get("quantity")-(int)row.get("distributed");
        boolean cancel=c.action.equals("cancel");
        if (cancel ? c.amount!=0 : (!(boolean)row.get("ready") || c.amount<1 || c.amount>left ||
                (!(boolean)row.get("partial") && c.amount!=left))) throw invalid();
        String status=cancel?"CANCELLED":c.amount==left?"COMPLETED":"ACTIVE";
        if (db.update("""
            update donations set distributed=distributed+?,status=?,version=version+1
            where id=? and version=? and pickup_end>clock_timestamp()
            """,c.amount,status,id,c.version)!=1) throw conflict();
        log(id,actor,cancel?"Cancelled":c.amount==left?"Completed":"Partial handover");
        return id;
    }

    private void log(UUID id,UUID actor,String action) {
        db.update("""
            insert into donation_events(donation,actor,action,quantity,distributed,version)
            select id,?,?,quantity,distributed,version from donations where id=?
            """,actor,action,id);
    }

    @Scheduled(fixedDelay=30000)
    @Transactional
    public void expire() {
        db.update("""
            with due as (select id from donations where status='ACTIVE' and pickup_end<=now()
                         order by pickup_end limit 500 for update skip locked),
            changed as (update donations d set status='EXPIRED',version=version+1
                        from due where d.id=due.id returning d.*)
            insert into donation_events(donation,action,quantity,distributed,version)
            select id,'Expired',quantity,distributed,version from changed
            """);
    }
}