package com.lnt.library.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** POST /api/reservations. expiryDate is optional (defaults to today + 7 days). */
public record ReservationRequest(
        @NotNull Long bookId,
        @NotNull Long memberId,
        @FutureOrPresent LocalDate expiryDate) {
}
