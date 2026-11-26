package com.lnt.library.service;

import com.lnt.library.dto.LoanRequest;
import com.lnt.library.model.BookCopy;
import com.lnt.library.model.Loan;
import com.lnt.library.model.Member;
import com.lnt.library.model.Reservation;
import com.lnt.library.repository.BookCopyRepository;
import com.lnt.library.repository.LoanRepository;
import com.lnt.library.repository.ReservationRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Circulation. Every write locks the title first (then the member, when one is involved) and only then reads
 * the rows its rules depend on. With READ COMMITTED isolation those reads see everything committed before the
 * lock, so two desks working on the same title or member at once are serialised, not interleaved.
 */
@Service
public class LoanService {

    static final int LOAN_DAYS = 14;
    static final int MAX_ACTIVE_LOANS = 5;

    private final LoanRepository loans;
    private final BookCopyRepository copyRepo;
    private final ReservationRepository reservations;
    private final BookService books;
    private final MemberService members;
    private final ReservationService reservationService;

    public LoanService(LoanRepository loans, BookCopyRepository copyRepo, ReservationRepository reservations,
                       BookService books, MemberService members, ReservationService reservationService) {
        this.loans = loans;
        this.copyRepo = copyRepo;
        this.reservations = reservations;
        this.books = books;
        this.members = members;
        this.reservationService = reservationService;
    }

    /** overdue=true narrows to ACTIVE loans past their due date. */
    public List<Loan> filter(Long memberId, Long copyId, Loan.Status status, boolean overdue) {
        List<Loan> result = loans.filter(memberId, copyId, overdue ? Loan.Status.ACTIVE : status);
        return overdue ? result.stream().filter(Loan::isOverdue).toList() : result;
    }

    public Loan get(Long id) {
        return loans.findById(id).orElseThrow(() -> Fail.notFound("Loan", id));
    }

    /**
     * Issue rules: member ACTIVE, nothing overdue and under the borrowing limit; copy AVAILABLE; and the copy
     * isn't needed to cover other members' reservations. Fulfils the borrower's own reservation for the title.
     */
    @Transactional
    public Loan issue(LoanRequest req) {
        Long bookId = copyRepo.findBookId(req.copyId()).orElseThrow(() -> Fail.notFound("Copy", req.copyId()));
        books.lock(bookId);
        Member member = members.lock(req.memberId());
        BookCopy copy = copyRepo.findById(req.copyId()).orElseThrow(() -> Fail.notFound("Copy", req.copyId()));
        LocalDate today = LocalDate.now();

        String who = "Member " + member.getMembershipNumber();
        if (member.getMemberStatus() != Member.Status.ACTIVE) {
            throw Fail.conflict(who + " is " + member.getMemberStatus() + "; only ACTIVE members can borrow");
        }
        if (loans.existsByMemberMemberIdAndLoanStatusAndDueDateBefore(member.getMemberId(), Loan.Status.ACTIVE, today)) {
            throw Fail.conflict(who + " has overdue loans; they must be returned before borrowing more");
        }
        if (loans.countByMemberMemberIdAndLoanStatus(member.getMemberId(), Loan.Status.ACTIVE) >= MAX_ACTIVE_LOANS) {
            throw Fail.conflict(who + " already has " + MAX_ACTIVE_LOANS + " books on loan (the borrowing limit)");
        }
        if (copy.getCopyStatus() != BookCopy.Status.AVAILABLE) {
            throw Fail.conflict("Copy " + copy.getAccessionNumber() + " is " + copy.getCopyStatus() + ", not AVAILABLE");
        }
        long free = copyRepo.countByBookBookIdAndCopyStatus(bookId, BookCopy.Status.AVAILABLE);
        long heldForOthers = reservations.countByBookBookIdAndMemberMemberIdNotAndReservationStatus(
                bookId, member.getMemberId(), Reservation.Status.ACTIVE);
        if (free <= heldForOthers) {
            throw Fail.conflict("Available copies of '" + copy.getBook().getTitle()
                    + "' are held for members with earlier reservations");
        }
        reservations.findFirstByBookBookIdAndMemberMemberIdAndReservationStatus(bookId, member.getMemberId(),
                Reservation.Status.ACTIVE).ifPresent(r -> r.setReservationStatus(Reservation.Status.FULFILLED));

        Loan loan = new Loan();
        loan.setLoanNumber(UUID.randomUUID().toString().replace("-", "")); // unique placeholder until the id exists
        loan.setCopy(copy);
        loan.setMember(member);
        loan.setIssueDate(today);
        loan.setDueDate(req.dueDate() != null ? req.dueDate() : today.plusDays(LOAN_DAYS));
        loan.setIssuedBy(Staff.username());
        copy.setCopyStatus(BookCopy.Status.ISSUED);
        loans.saveAndFlush(loan);
        loan.setLoanNumber("LN-%04d".formatted(loan.getLoanId())); // sequential, never collides
        return loan;
    }

    /**
     * Renew rules: only ACTIVE loans; at most LOAN_DAYS from today; refused while other members' holds
     * on the title outnumber its free copies (they are waiting for this copy).
     */
    @Transactional
    public Loan updateDueDate(Long id, LocalDate dueDate) {
        Long bookId = loans.findBookId(id).orElseThrow(() -> Fail.notFound("Loan", id));
        books.lock(bookId);
        Loan loan = get(id);
        if (loan.getLoanStatus() != Loan.Status.ACTIVE) {
            throw Fail.conflict("Loan " + loan.getLoanNumber() + " is returned; only ACTIVE loans can be renewed");
        }
        LocalDate latest = LocalDate.now().plusDays(LOAN_DAYS);
        if (dueDate.isAfter(latest)) {
            throw Fail.badRequest("A renewal can move the due date to " + latest + " at the latest (" + LOAN_DAYS + " days from today)");
        }
        long free = copyRepo.countByBookBookIdAndCopyStatus(bookId, BookCopy.Status.AVAILABLE);
        long heldForOthers = reservations.countByBookBookIdAndMemberMemberIdNotAndReservationStatus(
                bookId, loan.getMember().getMemberId(), Reservation.Status.ACTIVE);
        if (heldForOthers > free) {
            throw Fail.conflict("'" + loan.getCopy().getBook().getTitle() + "' is reserved by other members; it must be returned, not renewed");
        }
        loan.setDueDate(dueDate);
        return loans.save(loan);
    }

    /** Return rule: copy goes back to AVAILABLE (offered to the next hold), or MAINTENANCE when damaged. */
    @Transactional
    public Loan returnLoan(Long id, boolean damaged) {
        Long bookId = loans.findBookId(id).orElseThrow(() -> Fail.notFound("Loan", id));
        books.lock(bookId);
        Loan loan = get(id);
        if (loan.getLoanStatus() != Loan.Status.ACTIVE) {
            throw Fail.conflict("Loan " + loan.getLoanNumber() + " is already returned");
        }
        loan.setLoanStatus(Loan.Status.RETURNED);
        loan.setReturnDate(LocalDate.now());
        loan.setReturnedBy(Staff.username());
        loan.getCopy().setCopyStatus(damaged ? BookCopy.Status.MAINTENANCE : BookCopy.Status.AVAILABLE);
        loans.save(loan);
        if (!damaged) {
            reservationService.startPickupWindows(bookId);
        }
        return loan;
    }
}
