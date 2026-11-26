package com.lnt.library.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Shorthand for the HTTP errors services throw. ApiExceptionHandler turns them into ApiError JSON. */
final class Fail {

    static final String STALE = "This record was changed by someone else. Reload it and try again.";

    private Fail() {
    }

    static ResponseStatusException notFound(String what, Long id) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, what + " " + id + " not found");
    }

    /** A business rule rejected the operation (409). */
    static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    static ResponseStatusException forbidden(String message) {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, message);
    }

    /** Optimistic lock for request bodies that carry a version: an edit based on an old read is rejected. */
    static void checkVersion(Long sent, long current) {
        if (sent != null && sent != current) {
            throw conflict(STALE);
        }
    }

    static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
