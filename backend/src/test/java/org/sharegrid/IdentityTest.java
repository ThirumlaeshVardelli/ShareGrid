package org.sharegrid;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.*;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.*;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"sharegrid.access-seconds=4","spring.flyway.schemas=identity_tests",
        "spring.datasource.hikari.connection-init-sql=SET search_path TO identity_tests"})
@AutoConfigureMockMvc
@ActiveProfiles("demo")
class IdentityTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate db;
    @Autowired ObjectMapper mapper;
    @MockitoBean MailSender mail;
    String email=UUID.randomUUID()+"@example.test";
    String password="example long test password";
    String token;
    static final String ROOT="/api/v1/";
    static final String AUTH=ROOT+"auth/";

    @BeforeEach
    void capture() {
        doAnswer(call->{
            var message=call.getArgument(0,SimpleMailMessage.class);
            token=message.getText().split("#")[1];
            return null;
        }).when(mail).send(any(SimpleMailMessage.class));
    }

    ResultActions send(MockHttpServletRequestBuilder request,Object body) throws Exception {
        return mvc.perform(request.header("X-ShareGrid","1").contentType("application/json")
                .content(mapper.writeValueAsString(body)));
    }
    Map<String,String> registration(String role) {
        return new HashMap<>(Map.of("email",email,"password",password,"name","Test",
                "role",role,"institution","Test group","evidence","Example registry 123"));
    }
    ResultActions login(String secret) throws Exception {
        return send(post(AUTH+"login"),Map.of("email",email,"password",secret));
    }
    Cookie[] registered(String role) throws Exception {
        send(post(AUTH+"register"),registration(role)).andExpect(status().isOk());
        login(password).andExpect(status().isForbidden());
        send(post(AUTH+"verify"),Map.of("token",token)).andExpect(status().isOk());
        send(post(AUTH+"verify"),Map.of("token",token)).andExpect(status().isBadRequest());
        return login(password).andExpect(status().isOk()).andReturn().getResponse().getCookies();
    }

    @Test void migrationsAndRegistrationGuards() throws Exception {
        assertEquals("identity_tests",db.queryForObject("select current_schema()",String.class));
        assertTrue(db.queryForObject("select success from flyway_schema_history where version='1'",Boolean.class));
        send(post(AUTH+"register"),registration("ADMIN")).andExpect(status().isBadRequest());
        var data=registration("INSTITUTION_MANAGER");
        data.put("verified","true");
        send(post(AUTH+"register"),data).andExpect(status().isBadRequest());
        mvc.perform(post(AUTH+"logout")).andExpect(status().isForbidden());
        mvc.perform(get(ROOT+"me")).andExpect(status().isUnauthorized());
    }

    @Test void sessionLifecycle() throws Exception {
        var cookies=registered("RECIPIENT");
        assertEquals(2,cookies.length);
        for (var cookie:cookies) assertTrue(cookie.isHttpOnly());
        login("wrong").andExpect(status().isUnauthorized());
        mvc.perform(get(ROOT+"me").cookie(cookies)).andExpect(status().isOk());
        Thread.sleep(4200);
        mvc.perform(get(ROOT+"me").cookie(cookies)).andExpect(status().isUnauthorized());
        var next=send(post(AUTH+"refresh").cookie(cookies),Map.of()).andExpect(status().isOk())
                .andReturn().getResponse().getCookies();
        mvc.perform(get(ROOT+"me").cookie(next)).andExpect(status().isOk());
        send(post(AUTH+"refresh").cookie(cookies),Map.of()).andExpect(status().isUnauthorized());
        mvc.perform(get(ROOT+"me").cookie(next)).andExpect(status().isUnauthorized());
        var last=login(password).andReturn().getResponse().getCookies();
        send(post(AUTH+"logout").cookie(last),Map.of()).andExpect(status().isOk());
        mvc.perform(get(ROOT+"me").cookie(last)).andExpect(status().isUnauthorized());
        send(post(AUTH+"refresh").cookie(last),Map.of()).andExpect(status().isUnauthorized());
    }

    @Test void profileBookmarksAndReset() throws Exception {
        var user=registered("VOLUNTEER");
        send(patch(ROOT+"me").cookie(user),Map.of("name","Test","role","ADMIN")).andExpect(status().isBadRequest());
        send(put(ROOT+"bookmarks").cookie(user),Map.of("ids",List.of("books"))).andExpect(status().isOk());
        mvc.perform(get(ROOT+"me").cookie(user)).andExpect(jsonPath("$.bookmarks[0]").value("books"));
        send(post(AUTH+"forgot"),Map.of("email",email)).andExpect(status().isOk());
        var body=Map.of("token",token,"password",password+"changed");
        send(post(AUTH+"reset"),body).andExpect(status().isOk());
        send(post(AUTH+"reset"),body).andExpect(status().isBadRequest());
        mvc.perform(get(ROOT+"me").cookie(user)).andExpect(status().isUnauthorized());
        login(password).andExpect(status().isUnauthorized());
        login(password+"changed").andExpect(status().isOk());
        email=UUID.randomUUID()+"@example.test";
        mvc.perform(get(ROOT+"me").cookie(registered("BUSINESS_DONOR"))).andExpect(jsonPath("$.bookmarks").isEmpty());
    }

    @Test void onlyAdminsCanReview() throws Exception {
        var manager=registered("INSTITUTION_MANAGER");
        String path=ROOT+"admin/institutions";
        var id=db.queryForObject("select id from institutions where manager=(select id from accounts where email=?)",
                UUID.class,email);
        mvc.perform(get(path).cookie(manager)).andExpect(status().isForbidden());
        send(post(path+"/"+id).cookie(manager),Map.of("approve",true)).andExpect(status().isForbidden());
        email=UUID.randomUUID()+"@example.test";
        var admin=registered("INDIVIDUAL_DONOR");
        db.update("update accounts set role='ADMIN' where email=?",email);
        mvc.perform(get(path).cookie(admin)).andExpect(status().isOk());
        send(post(path+"/"+id).cookie(admin),Map.of("approve",false)).andExpect(status().isOk());
        send(put(ROOT+"institution").cookie(manager),Map.of("evidence","Updated")).andExpect(status().isOk());
        send(post(path+"/"+id).cookie(admin),Map.of("approve",true)).andExpect(status().isOk());
        mvc.perform(get(ROOT+"me").cookie(manager)).andExpect(jsonPath("$.status").value("APPROVED"));
        assertEquals(2,db.queryForObject("select count(*) from institution_reviews where institution_id=?",Integer.class,id));
    }

    @Test void deliveryFailureRollsBackAndAllowsRetry() throws Exception {
        doThrow(new MailSendException("offline")).when(mail).send(any(SimpleMailMessage.class));
        send(post(AUTH+"register"),registration("RECIPIENT")).andExpect(status().isServiceUnavailable());
        assertEquals(0,db.queryForObject("select count(*) from accounts where email=?", Integer.class,email));
        capture();
        send(post(AUTH+"register"),registration("RECIPIENT")).andExpect(status().isOk());
        db.update("update email_actions set expires_at=now() where owner_id=(select id from accounts where email=?)",email);
        send(post(AUTH+"verify"),Map.of("token",token)).andExpect(status().isBadRequest());
        for (int i=0; i<4; i++) send(post(AUTH+"resend"),Map.of("email",email)).andExpect(status().isOk());
        send(post(AUTH+"resend"),Map.of("email",email)).andExpect(status().isTooManyRequests());
    }
}