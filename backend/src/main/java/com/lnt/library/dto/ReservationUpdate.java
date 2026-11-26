package com.lnt.library.dto;

import com.lnt.library.model.Reservation;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** PUT /api/reservations/{id}: change expiry date and/or status. version: as last read; a stale value gets 409. */
public record ReservationUpdate(
        @NotNull LocalDate expiryDate,
        @NotNull Reservation.Status reservationStatus,
        Long version) {
}
