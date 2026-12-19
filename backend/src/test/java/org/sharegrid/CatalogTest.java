package org.sharegrid;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("demo")
class CatalogTest {
    @Autowired MockMvc mvc;

    @Test
    void exposesOnlyReadOnlyExamples() throws Exception {
        String path = "/api/v1/demo/needs";
        mvc.perform(get(path)).andExpect(status().isOk())
            .andExpect(jsonPath("$[0].id").value("rice"));
        mvc.perform(post(path)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/private")).andExpect(status().isUnauthorized());
    }
}