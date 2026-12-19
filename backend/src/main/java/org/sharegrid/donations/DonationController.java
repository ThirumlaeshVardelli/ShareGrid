package org.sharegrid.donations;

import jakarta.validation.Valid;
import java.security.Principal;
import java.util.*;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@EnableScheduling
@RestController
@RequestMapping("/api/v1/donations")
class DonationController {
    // Keep owner identity, contact and street address out of all discovery queries.
    private static final String PUBLIC = """
        d.id,title,category,description,detail,area,quantity,unit,partial,distributed,
        available,pickup_end,expiry,prepared,created,version,
        case when status='ACTIVE' and pickup_end<=now() then 'EXPIRED' else status end as status,
        coalesce((select string_agg(i.id::text,',' order by position)
                  from donation_images i where i.donation=d.id),'') as photos
        """;
    private final JdbcTemplate db;
    private final DonationService service;
    DonationController(JdbcTemplate db,DonationService service) { this.db=db; this.service=service; }

    @GetMapping
    Map<String,Object> discover(@RequestParam(defaultValue="") String q,
            @RequestParam(defaultValue="") String category,@RequestParam(defaultValue="false") boolean ready,
            @RequestParam(defaultValue="1") int page) {
        if (q.length()>100 || category.length()>30 || page<1 || page>1000000)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String where="""
             from donations d where status='ACTIVE' and pickup_end>now()
             and (?='' or category=?) and (not ? or available<=now())
             and strpos(lower(concat_ws(' ',title,area,description,category)),lower(?))>0
            """;
        var total=db.queryForObject("select count(*)"+where,Integer.class,category,category,ready,q.strip());
        var items=db.queryForList("select "+PUBLIC+where+" order by created desc,d.id limit 6 offset ?",
                category,category,ready,q.strip(),(page-1)*6);
        return Map.of("total",total,"items",items);
    }

    @GetMapping("/images/{id}")
    ResponseEntity<byte[]> photo(@PathVariable UUID id,Principal user) {
        var bytes=db.queryForList("""
            select content from donation_images i join donations d on i.donation=d.id
            where i.id=? and ((status='ACTIVE' and pickup_end>now()) or owner_id=?)
            """,byte[].class,id,user==null?null:UUID.fromString(user.getName()));
        if (bytes.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.IMAGE_JPEG)
            .header("Cross-Origin-Resource-Policy","same-origin").body(bytes.getFirst());
    }

    @GetMapping("/mine")
    Map<String,Object> mine(Principal user,@RequestParam(defaultValue="1") int page) {
        if (page<1 || page>1000000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var actor=UUID.fromString(user.getName());
        var stats=db.queryForMap("""
            select count(*) as total,count(*) filter(where status='ACTIVE' and pickup_end>now()) as active,
                   count(*) filter(where status='COMPLETED') as completed,
                   count(*) filter(where distributed>0) as contributed
            from donations where owner_id=?
            """,actor);
        stats.put("items",db.queryForList("select "+PUBLIC+
            " from donations d where owner_id=? order by created desc,d.id limit 6 offset ?",actor,(page-1)*6));
        return stats;
    }

    @GetMapping("/mine/{id}")
    Map<String,Object> detail(Principal user,@PathVariable UUID id) {
        var result=db.queryForList("select "+PUBLIC+"""
            ,p.address,p.contact from donations d join pickup_details p on p.donation=d.id
            where d.id=? and d.owner_id=?
            """,id,UUID.fromString(user.getName())).stream().findFirst()
            .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        result.put("history",db.queryForList("""
            select action,quantity,distributed,version,occurred from donation_events
            where donation=? order by version desc
            """,id));
        return result;
    }

    @PostMapping(value={"","/{id}/edit"},consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    Map<String,UUID> save(Principal user,@RequestHeader("Idempotency-Key") UUID key,
            @PathVariable(required=false) UUID id,@Valid @RequestPart("draft") DonationService.Draft draft,
            @RequestPart(value="photos",required=false) List<MultipartFile> photos) {
        return Map.of("id",service.save(UUID.fromString(user.getName()),key,id,draft,photos==null?List.of():photos));
    }

    @PostMapping("/{id}/activity")
    Map<String,UUID> change(Principal user,@RequestHeader("Idempotency-Key") UUID key,
            @PathVariable UUID id,@Valid @RequestBody DonationService.Change change) {
        return Map.of("id",service.change(UUID.fromString(user.getName()),key,id,change));
    }
}