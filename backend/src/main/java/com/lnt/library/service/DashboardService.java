package com.lnt.library.service;

import com.lnt.library.dto.DashboardStats;
import com.lnt.library.model.BookCopy;
import com.lnt.library.model.Loan;
import com.lnt.library.model.Member;
import com.lnt.library.model.Reservation;
import com.lnt.library.repository.*;
import java.time.LocalDate;
import org.springframework.stereotype.Service;

@Service
public class DashboardService {

    private final BookRepository books;
    private final BookCopyRepository copies;
    private final LoanRepository loans;
    private final MemberRepository members;
    private final ReservationRepository reservations;

    public DashboardService(BookRepository books, BookCopyRepository copies, LoanRepository loans,
                            MemberRepository members, ReservationRepository reservations) {
        this.books = books;
        this.copies = copies;
        this.loans = loans;
        this.members = members;
        this.reservations = reservations;
    }

    public DashboardStats stats() {
        return new DashboardStats(
                books.count(),
                copies.count(),
                copies.countByCopyStatus(BookCopy.Status.AVAILABLE),
                loans.countByLoanStatus(Loan.Status.ACTIVE),
                loans.countByLoanStatusAndDueDateBefore(Loan.Status.ACTIVE, LocalDate.now()),
                members.countByMemberStatus(Member.Status.ACTIVE),
                reservations.countByReservationStatus(Reservation.Status.ACTIVE));
    }
}
