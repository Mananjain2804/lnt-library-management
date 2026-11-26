package com.lnt.library.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Login and logout are handled by Spring Security at /api/auth/login and /api/auth/logout (see SecurityConfig). */
@RestController
public class AuthController {

    public record CurrentUser(String username, String role) {
    }

    @GetMapping("/api/auth/me")
    public CurrentUser me(Authentication auth) {
        String role = auth.getAuthorities().stream()
                .map(a -> a.getAuthority())
                .filter(a -> a.startsWith("ROLE_"))
                .map(a -> a.substring("ROLE_".length()))
                .findFirst()
                .orElse("");
        return new CurrentUser(auth.getName(), role);
    }
}
