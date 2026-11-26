package com.lnt.library.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** PUT /api/loans/{id}: renew an ACTIVE loan by moving its due date. */
public record LoanUpdate(@NotNull @FutureOrPresent LocalDate dueDate) {
}
