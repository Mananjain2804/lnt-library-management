package com.lnt.library.controller;

import com.lnt.library.dto.ApiError;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

/** Turns exceptions into ApiError JSON: 400 validation, 404 not found, 409 business rule / constraint. */
@RestControllerAdvice
public class ApiExceptionHandler {

    /** DB constraint name -> message a librarian can act on. */
    private static final Map<String, String> CONSTRAINTS = Map.of(
            "uq_book_isbn", "A book with this ISBN already exists",
            "uq_member_number", "This membership number is already in use",
            "uq_member_email", "This email is already registered",
            "uq_copy_accession", "This accession number is already in use",
            "uq_loan_number", "Loan number clash; please retry",
            "uq_loan_active_copy", "This copy already has an active loan",
            "uq_reservation_active", "Member already has an active reservation for this title",
            "foreign key constraint fails", "Record is still referenced by other records");

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ApiError> status(ResponseStatusException e) {
        return body(HttpStatus.valueOf(e.getStatusCode().value()), e.getReason(), null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiError> invalid(MethodArgumentNotValidException e) {
        Map<String, String> fields = new LinkedHashMap<>();
        e.getBindingResult().getFieldErrors().forEach(f -> fields.putIfAbsent(f.getField(), f.getDefaultMessage()));
        return body(HttpStatus.BAD_REQUEST, "Validation failed", fields);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ApiError> unreadable(HttpMessageNotReadableException e) {
        return body(HttpStatus.BAD_REQUEST, "Malformed JSON or invalid value (check dates are yyyy-MM-dd and statuses are valid)", null);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ApiError> badParam(MethodArgumentTypeMismatchException e) {
        return body(HttpStatus.BAD_REQUEST, "Invalid value '" + e.getValue() + "' for parameter '" + e.getName() + "'", null);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ApiError> integrity(DataIntegrityViolationException e) {
        String raw = String.valueOf(e.getMostSpecificCause().getMessage());
        String message = CONSTRAINTS.entrySet().stream()
                .filter(c -> raw.contains(c.getKey()))
                .map(Map.Entry::getValue)
                .findFirst()
                .orElse("Conflicts with existing data: " + raw);
        return body(HttpStatus.CONFLICT, message, null);
    }

    /** Optimistic lock: the request was based on an older version of the row. */
    @ExceptionHandler(OptimisticLockingFailureException.class)
    ResponseEntity<ApiError> stale(OptimisticLockingFailureException e) {
        return body(HttpStatus.CONFLICT, "This record was changed by someone else. Reload it and try again.", null);
    }

    /** Row lock wait timeout or deadlock victim: safe to retry. */
    @ExceptionHandler(PessimisticLockingFailureException.class)
    ResponseEntity<ApiError> busy(PessimisticLockingFailureException e) {
        return body(HttpStatus.CONFLICT, "Another desk is updating this record right now. Please try again.", null);
    }

    private static ResponseEntity<ApiError> body(HttpStatus status, String message, Map<String, String> fields) {
        return ResponseEntity.status(status)
                .body(new ApiError(Instant.now(), status.value(), status.getReasonPhrase(), message, fields));
    }
}
