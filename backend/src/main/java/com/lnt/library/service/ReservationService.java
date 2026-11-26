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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReservationService {

    static final int HOLD_DAYS = 7;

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
     * at most one ACTIVE reservation per member per title.
     */
    @Transactional
    public Reservation create(ReservationRequest req) {
        Book book = books.get(req.bookId());
        Member member = members.get(req.memberId());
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

    public Reservation update(Long id, ReservationUpdate req) {
        Reservation r = get(id);
        if (req.expiryDate().isBefore(r.getReservationDate())) {
            throw Fail.badRequest("Expiry date cannot be before the reservation date " + r.getReservationDate());
        }
        r.setExpiryDate(req.expiryDate());
        r.setReservationStatus(req.reservationStatus());
        return reservations.save(r); // re-activating a duplicate hits uq_reservation_active -> 409
    }

    /** Rule: reservations are never hard-deleted; DELETE cancels an ACTIVE one. */
    public Reservation cancel(Long id) {
        Reservation r = get(id);
        if (r.getReservationStatus() != Reservation.Status.ACTIVE) {
            throw Fail.conflict("Reservation is " + r.getReservationStatus() + "; only ACTIVE reservations can be cancelled");
        }
        r.setReservationStatus(Reservation.Status.CANCELLED);
        return reservations.save(r);
    }
}
