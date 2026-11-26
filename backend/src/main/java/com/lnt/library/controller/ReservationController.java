package com.lnt.library.controller;

import com.lnt.library.dto.ReservationRequest;
import com.lnt.library.dto.ReservationUpdate;
import com.lnt.library.model.Reservation;
import com.lnt.library.service.ReservationService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService service;

    public ReservationController(ReservationService service) {
        this.service = service;
    }

    @GetMapping
    public List<Reservation> list(@RequestParam(required = false) Long memberId,
                                  @RequestParam(required = false) Long bookId,
                                  @RequestParam(required = false) Reservation.Status status) {
        return service.filter(memberId, bookId, status);
    }

    @GetMapping("/{id}")
    public Reservation get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Reservation create(@Valid @RequestBody ReservationRequest req) {
        return service.create(req);
    }

    @PutMapping("/{id}")
    public Reservation update(@PathVariable Long id, @Valid @RequestBody ReservationUpdate req) {
        return service.update(id, req);
    }

    /** Soft delete: returns the reservation with status CANCELLED. */
    @DeleteMapping("/{id}")
    public Reservation cancel(@PathVariable Long id) {
        return service.cancel(id);
    }
}
