package com.lnt.library.service;

import com.lnt.library.dto.ReservationRequest;
import com.lnt.library.dto.ReservationUpdate;
import com.lnt.library.model.Book;
import com.lnt.library.model.BookCopy;
import com.lnt.library.model.Member;
import com.lnt.library.model.Reservation;
import com.lnt.library.repository.BookCopyRepository;
import com.lnt.library.repository.ReservationRepository;
import java.time.LocalDate;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Hold lifecycle: a reservation waits in the title's queue (default 30 days). When a copy becomes free for it,
 * its expiry is pulled in to a 7-day pickup window. Holds past expiry are marked EXPIRED nightly (and at startup),
 * which frees their copies for the next member in the queue.
 */
@Service
public class ReservationService {

    static final int HOLD_DAYS = 30;
    static final int PICKUP_DAYS = 7;
    private static final Logger log = LoggerFactory.getLogger(ReservationService.class);

    private final ReservationRepository reservations;
    private final BookCopyRepository copyRepo;
    private final BookService books;
    private final MemberService members;

    public ReservationService(ReservationRepository reservations, BookCopyRepository copyRepo,
                              BookService books, MemberService members) {
        this.reservations = reservations;
        this.copyRepo = copyRepo;
        this.books = books;
        this.members = members;
    }

    public List<Reservation> filter(Long memberId, Long bookId, Reservation.Status status) {
        return reservations.filter(memberId, bookId, status);
    }

    public Reservation get(Long id) {
        return reservations.findById(id).orElseThrow(() -> Fail.notFound("Reservation", id));
    }

    /**
     * Reserve rules: member ACTIVE; no copy is free for them (every AVAILABLE copy is already held);
     * at most one ACTIVE reservation per member per title. Locks the title, then the member.
     */
    @Transactional
    public Reservation create(ReservationRequest req) {
        Book book = books.lock(req.bookId());
        Member member = members.lock(req.memberId());
        if (member.getMemberStatus() != Member.Status.ACTIVE) {
            throw Fail.conflict("Member " + member.getMembershipNumber() + " is " + member.getMemberStatus()
                    + "; only ACTIVE members can reserve");
        }
        if (reservations.existsByBookBookIdAndMemberMemberIdAndReservationStatus(book.getBookId(),
                member.getMemberId(), Reservation.Status.ACTIVE)) {
            throw Fail.conflict(member.getFullName() + " already has an active reservation for '" + book.getTitle() + "'");
        }
        long free = copyRepo.countByBookBookIdAndCopyStatus(book.getBookId(), BookCopy.Status.AVAILABLE);
        long held = reservations.countByBookBookIdAndReservationStatus(book.getBookId(), Reservation.Status.ACTIVE);
        if (free > held) {
            throw Fail.conflict("A copy of '" + book.getTitle() + "' is available; issue it instead of reserving");
        }
        LocalDate today = LocalDate.now();
        Reservation r = new Reservation();
        r.setBook(book);
        r.setMember(member);
        r.setReservationDate(today);
        r.setExpiryDate(req.expiryDate() != null ? req.expiryDate() : today.plusDays(HOLD_DAYS));
        return reservations.save(r);
    }

    @Transactional
    public Reservation update(Long id, ReservationUpdate req) {
        Reservation r = get(id);
        Fail.checkVersion(req.version(), r.getVersion());
        if (req.expiryDate().isBefore(r.getReservationDate())) {
            throw Fail.badRequest("Expiry date cannot be before the reservation date " + r.getReservationDate());
        }
        r.setExpiryDate(req.expiryDate());
        r.setReservationStatus(req.reservationStatus());
        return reservations.save(r); // re-activating a duplicate hits uq_reservation_active -> 409
    }

    /** Rule: reservations are never hard-deleted; DELETE cancels an ACTIVE one. */
    @Transactional
    public Reservation cancel(Long id) {
        Reservation r = get(id);
        if (r.getReservationStatus() != Reservation.Status.ACTIVE) {
            throw Fail.conflict("Reservation is " + r.getReservationStatus() + "; only ACTIVE reservations can be cancelled");
        }
        r.setReservationStatus(Reservation.Status.CANCELLED);
        return reservations.save(r);
    }

    /**
     * Offers the title's free copies to the oldest holds: each of those holds now has PICKUP_DAYS to collect.
     * Called whenever a copy becomes AVAILABLE (return, new copy, repaired copy, expired hold).
     */
    @Transactional
    public void startPickupWindows(Long bookId) {
        books.lock(bookId); // no-op when the caller already holds it
        long free = copyRepo.countByBookBookIdAndCopyStatus(bookId, BookCopy.Status.AVAILABLE);
        LocalDate pickupBy = LocalDate.now().plusDays(PICKUP_DAYS);
        reservations.findByBookBookIdAndReservationStatusOrderByReservationDateAscReservationIdAsc(bookId, Reservation.Status.ACTIVE)
                .stream()
                .limit(free)
                .filter(r -> r.getExpiryDate().isAfter(pickupBy))
                .forEach(r -> r.setExpiryDate(pickupBy));
    }

    /** Nightly at 00:05, and once at startup to catch up after downtime. */
    @Scheduled(cron = "0 5 0 * * *")
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void expireHolds() {
        List<Reservation> expired = reservations.findByReservationStatusAndExpiryDateBefore(Reservation.Status.ACTIVE, LocalDate.now());
        expired.forEach(r -> r.setReservationStatus(Reservation.Status.EXPIRED));
        reservations.flush();
        expired.stream().map(r -> r.getBook().getBookId()).distinct().forEach(this::startPickupWindows);
        if (!expired.isEmpty()) {
            log.info("Expired {} reservation(s) past their expiry date", expired.size());
        }
    }
}
