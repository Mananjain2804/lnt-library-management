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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LoanService {

    static final int LOAN_DAYS = 14;

    private final LoanRepository loans;
    private final BookCopyRepository copyRepo;
    private final ReservationRepository reservations;
    private final CopyService copies;
    private final MemberService members;

    public LoanService(LoanRepository loans, BookCopyRepository copyRepo, ReservationRepository reservations,
                       CopyService copies, MemberService members) {
        this.loans = loans;
        this.copyRepo = copyRepo;
        this.reservations = reservations;
        this.copies = copies;
        this.members = members;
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
     * Issue rules: member ACTIVE, copy AVAILABLE, and the copy isn't needed to cover other members'
     * reservations. Fulfils the borrower's own reservation for the title, if any.
     */
    @Transactional
    public Loan issue(LoanRequest req) {
        BookCopy copy = copies.get(req.copyId());
        Member member = members.get(req.memberId());
        if (member.getMemberStatus() != Member.Status.ACTIVE) {
            throw Fail.conflict("Member " + member.getMembershipNumber() + " is " + member.getMemberStatus()
                    + "; only ACTIVE members can borrow");
        }
        if (copy.getCopyStatus() != BookCopy.Status.AVAILABLE) {
            throw Fail.conflict("Copy " + copy.getAccessionNumber() + " is " + copy.getCopyStatus() + ", not AVAILABLE");
        }
        Long bookId = copy.getBook().getBookId();
        long free = copyRepo.countByBookBookIdAndCopyStatus(bookId, BookCopy.Status.AVAILABLE);
        long heldForOthers = reservations.countByBookBookIdAndMemberMemberIdNotAndReservationStatus(
                bookId, member.getMemberId(), Reservation.Status.ACTIVE);
        if (free <= heldForOthers) {
            throw Fail.conflict("Available copies of '" + copy.getBook().getTitle()
                    + "' are held for members with earlier reservations");
        }
        reservations.findFirstByBookBookIdAndMemberMemberIdAndReservationStatus(bookId, member.getMemberId(),
                Reservation.Status.ACTIVE).ifPresent(r -> r.setReservationStatus(Reservation.Status.FULFILLED));

        LocalDate today = LocalDate.now();
        Loan loan = new Loan();
        // ponytail: ms timestamp is unique enough at a library desk; a same-ms collision hits uq_loan_number -> 409. Use a DB sequence if issuing goes high-volume.
        loan.setLoanNumber("LN-" + System.currentTimeMillis());
        loan.setCopy(copy);
        loan.setMember(member);
        loan.setIssueDate(today);
        loan.setDueDate(req.dueDate() != null ? req.dueDate() : today.plusDays(LOAN_DAYS));
        copy.setCopyStatus(BookCopy.Status.ISSUED);
        return loans.save(loan); // concurrent double-issue of one copy -> uq_loan_active_copy -> 409
    }

    /** Renew: move the due date of an ACTIVE loan. */
    @Transactional
    public Loan updateDueDate(Long id, LocalDate dueDate) {
        Loan loan = get(id);
        if (loan.getLoanStatus() != Loan.Status.ACTIVE) {
            throw Fail.conflict("Loan " + loan.getLoanNumber() + " is returned; only ACTIVE loans can be renewed");
        }
        loan.setDueDate(dueDate);
        return loans.save(loan);
    }

    /** Return rule: copy goes back to AVAILABLE, or MAINTENANCE when damaged. */
    @Transactional
    public Loan returnLoan(Long id, boolean damaged) {
        Loan loan = get(id);
        if (loan.getLoanStatus() != Loan.Status.ACTIVE) {
            throw Fail.conflict("Loan " + loan.getLoanNumber() + " is already returned");
        }
        loan.setLoanStatus(Loan.Status.RETURNED);
        loan.setReturnDate(LocalDate.now());
        loan.getCopy().setCopyStatus(damaged ? BookCopy.Status.MAINTENANCE : BookCopy.Status.AVAILABLE);
        return loans.save(loan);
    }
}
