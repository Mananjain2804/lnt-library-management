package com.lnt.library.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** POST /api/loans (issue). dueDate is optional (defaults to today + 14 days). */
public record LoanRequest(
        @NotNull Long copyId,
        @NotNull Long memberId,
        @FutureOrPresent LocalDate dueDate) {
}
