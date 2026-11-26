package com.lnt.library.dto;

import com.lnt.library.model.BookCopy;
import jakarta.validation.constraints.*;

/**
 * POST/PUT body for /api/book-copies. copyStatus is optional (defaults to AVAILABLE).
 * version: on PUT, the version the client last read; a stale value gets 409.
 */
public record CopyRequest(
        @NotNull Long bookId,
        @NotBlank @Size(max = 30) String accessionNumber,
        @Size(max = 50) String shelfLocation,
        BookCopy.Status copyStatus,
        @Size(max = 255) String conditionNotes,
        Long version) {
}
