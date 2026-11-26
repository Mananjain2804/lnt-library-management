package com.lnt.library.config;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Session login for staff, two roles:
 * LIBRARIAN = everything; ASSISTANT = circulation desk (members, loans, reservations) and read-only catalogue.
 * CSRF uses the SPA pattern: readable XSRF-TOKEN cookie, echoed by Angular's HttpClient as X-XSRF-TOKEN.
 */
@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        http
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/login", "/actuator/health", "/error").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/**").authenticated()
                        // Catalogue maintenance, member removal and hold edits are librarian-only.
                        .requestMatchers("/api/books/**", "/api/book-copies/**").hasRole("LIBRARIAN")
                        .requestMatchers(HttpMethod.DELETE, "/api/members/**").hasRole("LIBRARIAN")
                        .requestMatchers(HttpMethod.PUT, "/api/reservations/**").hasRole("LIBRARIAN")
                        // Circulation desk: register/edit members, issue/return/renew, reserve/cancel.
                        .requestMatchers("/api/members/**", "/api/loans/**", "/api/reservations/**")
                        .hasAnyRole("LIBRARIAN", "ASSISTANT")
                        .anyRequest().denyAll())
                .formLogin(form -> form
                        .loginProcessingUrl("/api/auth/login")
                        .successHandler((req, res, auth) -> res.setStatus(HttpStatus.NO_CONTENT.value()))
                        .failureHandler((req, res, e) -> writeError(res, HttpStatus.UNAUTHORIZED, "Invalid username or password")))
                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .logoutSuccessHandler((req, res, auth) -> res.setStatus(HttpStatus.NO_CONTENT.value())))
                .csrf(csrf -> csrf.spa())
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((req, res, e) -> writeError(res, HttpStatus.UNAUTHORIZED, "Please sign in"))
                        .accessDeniedHandler((req, res, e) -> writeError(res, HttpStatus.FORBIDDEN, "Your role is not allowed to do this")));
        return http.build();
    }

    /**
     * Staff accounts from .env, BCrypt-hashed at startup; no credentials live in the repo.
     * ponytail: two fixed accounts. Move to a staff table or SSO/LDAP when the library needs per-person logins.
     */
    @Bean
    UserDetailsService staff(@Value("${library.librarian.username}") String librarian,
                             @Value("${library.librarian.password}") String librarianPassword,
                             @Value("${library.assistant.username}") String assistant,
                             @Value("${library.assistant.password}") String assistantPassword,
                             PasswordEncoder encoder) {
        return new InMemoryUserDetailsManager(
                User.withUsername(librarian).password(encoder.encode(librarianPassword)).roles("LIBRARIAN").build(),
                User.withUsername(assistant).password(encoder.encode(assistantPassword)).roles("ASSISTANT").build());
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    /** Same JSON shape as ApiError. Messages are fixed strings, so plain formatting is safe. */
    private static void writeError(HttpServletResponse res, HttpStatus status, String message) throws IOException {
        res.setStatus(status.value());
        res.setContentType("application/json");
        res.getWriter().write("{\"timestamp\":\"%s\",\"status\":%d,\"error\":\"%s\",\"message\":\"%s\"}"
                .formatted(Instant.now(), status.value(), status.getReasonPhrase(), message));
    }
}
