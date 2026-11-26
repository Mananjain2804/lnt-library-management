package com.lnt.library.dto;

import java.time.Instant;
import java.util.Map;

/** Body of every error response. fieldErrors is set only for validation failures (400). */
public record ApiError(
        Instant timestamp,
        int status,
        String error,
        String message,
        Map<String, String> fieldErrors) {
}
