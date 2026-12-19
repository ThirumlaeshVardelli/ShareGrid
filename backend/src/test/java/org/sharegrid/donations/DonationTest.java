package org.sharegrid.donations;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"spring.flyway.schemas=donation_tests",
    "spring.datasource.hikari.connection-init-sql=SET search_path TO donation_tests"})
@AutoConfigureMockMvc
@ActiveProfiles("demo")
class DonationTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate db;
    @Autowired ObjectMapper mapper;
    @Autowired PasswordEncoder passwords;
    @Autowired DonationService service;

    static final String URL="/api/v1/donations";
    Map<String,Object> draft=new HashMap<>();
    Cookie[] donor;
    Cookie[] account(String role) throws Exception {
        String email=UUID.randomUUID()+"@example.test";
        db.update("insert into accounts(id,email,display_name,role,password_hash,verified) values(?,?,?,?,?,true)",
            UUID.randomUUID(),email,"Tester",role,passwords.encode("test-only-password"));
        return mvc.perform(post("/api/v1/auth/login").header("X-ShareGrid","1").contentType("application/json")
            .content(mapper.writeValueAsBytes(Map.of("email",email,"password","test-only-password"))))
            .andExpect(status().isOk()).andReturn().getResponse().getCookies();
    }
    @BeforeEach void setup() throws Exception {
        donor=account("INDIVIDUAL_DONOR");
        draft.putAll(Map.of("title","QA "+UUID.randomUUID(),"category","Books","description","Story collection",
            "detail","English","area","North","address","private address","contact","private phone",
            "quantity",5,"unit","books","partial",true));
        var now=Instant.now();
        draft.put("available",now.minusSeconds(120));
        draft.put("pickup_end",now.plusSeconds(3600));
        draft.put("expiry",now.plusSeconds(7200));
        draft.put("images",List.of());
    }
    ResultActions save(String path,UUID key,Cookie[] user,MockMultipartFile... files) throws Exception {
        var req=multipart(URL+path).file(new MockMultipartFile("draft","","application/json",
            mapper.writeValueAsBytes(draft)));
        for (var file:files) req.file(file);
        return mvc.perform(req.header("Idempotency-Key",key).header("X-ShareGrid","1").cookie(user));
    }
    String create(MockMultipartFile... files) throws Exception {
        return mapper.readTree(save("",UUID.randomUUID(),donor,files).andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString()).get("id").asText();
    }
    ResultActions change(String id,int amount,int version,UUID key,Cookie[] user) throws Exception {
        return mvc.perform(post(URL+"/"+id+"/activity").cookie(user).header("Idempotency-Key",key)
            .header("X-ShareGrid","1").contentType("application/json").content(mapper.writeValueAsBytes(
            Map.of("action",amount==0?"cancel":"handover","amount",amount,"version",version))));
    }
    @Test void retriesAndOwnership() throws Exception {
        var key=UUID.randomUUID();
        var first=save("",key,donor).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        save("",key,donor).andExpect(content().string(first));
        String id=mapper.readTree(first).get("id").asText();
        draft.put("quantity",9);
        save("",key,donor).andExpect(status().isConflict());
        var other=account("BUSINESS_DONOR");
        mvc.perform(get(URL+"/mine/"+id).cookie(other)).andExpect(status().isNotFound());
        change(id,0,1,UUID.randomUUID(),other).andExpect(status().isNotFound());
        save("",UUID.randomUUID(),account("RECIPIENT")).andExpect(status().isForbidden());
        draft.put("version",1);
        save("/"+id+"/edit",UUID.randomUUID(),other).andExpect(status().isNotFound());
        save("/"+id+"/edit",UUID.randomUUID(),donor).andExpect(status().isOk());
        change(id,0,2,UUID.randomUUID(),donor).andExpect(status().isOk());
        change(id,1,3,UUID.randomUUID(),donor).andExpect(status().isConflict());
        mvc.perform(get(URL+"/mine/"+id).cookie(donor)).andExpect(jsonPath("$.history.length()").value(3));
    }
    @Test void competingHandoversAndAudit() throws Exception {
        String id=create();
        var gate=new CyclicBarrier(2);
        Callable<Integer> action=()->{
            gate.await(10,TimeUnit.SECONDS);
            return change(id,3,1,UUID.randomUUID(),donor).andReturn().getResponse().getStatus();
        };
        try(var pool=Executors.newFixedThreadPool(2)) {
            var a=pool.submit(action);
            var b=pool.submit(action);
            assertEquals(Set.of(200,409),Set.of(a.get(),b.get()));
        }
        change(id,3,2,UUID.randomUUID(),donor).andExpect(status().isBadRequest());
        var key=UUID.randomUUID();
        for(int i=0;i<2;i++) change(id,2,2,key,donor).andExpect(status().isOk());
        mvc.perform(get(URL+"/mine").cookie(donor)).andExpect(jsonPath("$.completed").value(1));
        assertEquals(3,db.queryForObject("""
            select count(*) from donation_events e join donation_outbox o on e.id=o.event_id
            where donation=?
            """,Integer.class,UUID.fromString(id)));
    }
    @Test void safetyAndExpiry() throws Exception {
        draft.put("category","Food");
        save("",UUID.randomUUID(),donor).andExpect(status().isBadRequest());
        draft.put("safe",true);
        draft.put("prepared",Instant.now().minusSeconds(300));
        draft.put("expiry",Instant.now().minusSeconds(1));
        save("",UUID.randomUUID(),donor).andExpect(status().isBadRequest());
        draft.put("expiry",Instant.now().plusSeconds(4000));
        draft.put("partial",false);
        String id=create();
        change(id,1,1,UUID.randomUUID(),donor).andExpect(status().isBadRequest());
        db.update("update donations set pickup_end=now()-interval '1 second' where id=?",UUID.fromString(id));
        mvc.perform(get(URL).param("q",draft.get("title").toString())).andExpect(jsonPath("$.total").value(0));
        service.expire();
        service.expire();
        mvc.perform(get(URL+"/mine/"+id).cookie(donor)).andExpect(jsonPath("$.history[0].action").value("Expired"))
            .andExpect(jsonPath("$.history.length()").value(2));
    }
    @Test void imageSecurityAndPrivacy() throws Exception {
        var out=new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(12,10,BufferedImage.TYPE_INT_RGB),"png",out);
        out.write("private-trailer".getBytes());
        var good=new MockMultipartFile("photos","../a.png","image/png",out.toByteArray());
        for(var bad:List.of(new MockMultipartFile("photos","fake.png","image/png","<svg/>".getBytes()),
            new MockMultipartFile("photos","a.jpg","image/jpeg",out.toByteArray()),
            new MockMultipartFile("photos","big.png","image/png",new byte[5242881])))
            save("",UUID.randomUUID(),donor,bad).andExpect(status().isBadRequest());
        save("",UUID.randomUUID(),donor,good,good,good,good,good,good).andExpect(status().isBadRequest());
        String id=create(good,good);
        var body=mvc.perform(get(URL).param("q",draft.get("title").toString())).andExpect(jsonPath("$.total").value(1))
            .andReturn().getResponse().getContentAsString();
        assertFalse(body.contains("private")||body.contains("owner_id"));
        String photo=mapper.readTree(body).at("/items/0/photos").asText().split(",")[0];
        byte[] bytes=mvc.perform(get(URL+"/images/"+photo)).andExpect(content().contentType("image/jpeg"))
            .andReturn().getResponse().getContentAsByteArray();
        assertFalse(new String(bytes).contains("private-trailer"));
        change(id,0,1,UUID.randomUUID(),donor).andExpect(status().isOk());
        mvc.perform(get(URL+"/images/"+photo)).andExpect(status().isNotFound());
    }

    @Test void concurrentCreationAndEdit() throws Exception {
        var key=UUID.randomUUID();
        var gate=new CyclicBarrier(2);
        Callable<String> publish=()->{
            gate.await(10,TimeUnit.SECONDS);
            return save("",key,donor).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        };
        try(var pool=Executors.newFixedThreadPool(2)) {
            var a=pool.submit(publish);
            var b=pool.submit(publish);
            assertEquals(a.get(),b.get());
            String id=mapper.readTree(a.get()).get("id").asText();
            draft.put("version",1);
            draft.put("quantity",10);
            Callable<Integer> edit=()->{
                gate.await(10,TimeUnit.SECONDS);
                return save("/"+id+"/edit",UUID.randomUUID(),donor).andReturn().getResponse().getStatus();
            };
            var c=pool.submit(edit);
            var d=pool.submit(edit);
            assertEquals(Set.of(200,409),Set.of(c.get(),d.get()));
        }
        mvc.perform(get(URL+"/mine").cookie(donor)).andExpect(jsonPath("$.total").value(1));
    }

    @Test void discoveryWindowsCategoriesAndPagination() throws Exception {
        String q=draft.get("title").toString();
        draft.put("category","Groceries");
        save("",UUID.randomUUID(),donor).andExpect(status().isBadRequest());
        draft.put("safe",true);
        create();
        for(String c:List.of("Furniture","Essentials","Clothes","Books","Books","Books")) {
            draft.put("category",c);
            draft.put("available",Instant.now().plusSeconds(900));
            String id=create();
            change(id,1,1,UUID.randomUUID(),donor).andExpect(status().isBadRequest());
        }
        mvc.perform(get(URL).param("q",q)).andExpect(jsonPath("$.total").value(7))
            .andExpect(jsonPath("$.items.length()").value(6));
        mvc.perform(get(URL).param("q",q).param("page","2")).andExpect(jsonPath("$.items.length()").value(1));
        mvc.perform(get(URL).param("q",q).param("ready","true")).andExpect(jsonPath("$.total").value(1));
        mvc.perform(get(URL).param("q",q).param("category","Books")).andExpect(jsonPath("$.total").value(3));
    }
}