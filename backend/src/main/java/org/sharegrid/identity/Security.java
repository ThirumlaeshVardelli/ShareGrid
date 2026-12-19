package org.sharegrid.identity;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.*;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
class Security {
    @Bean
    PasswordEncoder passwords() {
        return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, Sessions sessions) throws Exception {
        // Reject simple cross-origin writes. Never enable arbitrary credentialed CORS.
        var filter = new OncePerRequestFilter() {
            protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
                    throws IOException, ServletException {
                if (!req.getMethod().equals("GET") && (!"1".equals(req.getHeader("X-ShareGrid"))
                        || "cross-site".equals(req.getHeader("Sec-Fetch-Site")))) {
                    res.sendError(403);
                    return;
                }
                var user = sessions.authenticate(req);
                if (user != null) {
                    var auth = new UsernamePasswordAuthenticationToken(user.id(), null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + user.role())));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
                chain.doFilter(req,res);
            }
        };
        return http.csrf(c -> c.disable())
            .sessionManagement(c -> c.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .addFilterBefore(filter, UsernamePasswordAuthenticationFilter.class)
            .exceptionHandling(c -> c.authenticationEntryPoint((req,res,e) -> res.setStatus(401)))
            .authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers(HttpMethod.GET,"/api/v1/demo/needs","/api/v1/donations","/api/v1/donations/images/*").permitAll()
                .requestMatchers("/api/v1/donations","/api/v1/donations/**").hasAnyRole("INDIVIDUAL_DONOR","BUSINESS_DONOR")
                .requestMatchers(HttpMethod.POST,"/api/v1/auth/**").permitAll()
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/v1/institution").hasRole("INSTITUTION_MANAGER")
                .requestMatchers("/api/v1/me","/api/v1/bookmarks").authenticated()
                .anyRequest().denyAll()).build();
    }
}