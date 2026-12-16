package com.lnt.library.service;

import com.lnt.library.dto.DashboardCharts;
import com.lnt.library.dto.DashboardCharts.Day;
import com.lnt.library.dto.DashboardCharts.Slice;
import com.lnt.library.dto.DashboardStats;
import com.lnt.library.model.BookCopy;
import com.lnt.library.model.Loan;
import com.lnt.library.model.Member;
import com.lnt.library.model.Reservation;
import com.lnt.library.repository.*;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class DashboardService {

    static final int TREND_DAYS = 30;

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

    public DashboardCharts charts() {
        LocalDate today = LocalDate.now();
        LocalDate from = today.minusDays(TREND_DAYS - 1);
        // Counted in memory over the loans that touch the window; move to a GROUP BY per day if loan volume grows.
        List<Loan> window = loans.outBetween(from, today);
        List<Day> trend = from.datesUntil(today.plusDays(1)).map(day -> new Day(day,
                window.stream().filter(l -> isOut(l, day)).count(),
                window.stream().filter(l -> isOut(l, day) && l.getDueDate().isBefore(day)).count())).toList();

        List<Slice> copyStatus = Arrays.stream(BookCopy.Status.values())
                .map(s -> new Slice(s.name(), copies.countByCopyStatus(s))).toList();

        List<Slice> byCategory = books.loansByCategory().stream()
                .map(r -> new Slice(r[0] == null ? "Uncategorised" : (String) r[0], (Long) r[1])).toList();

        List<Slice> memberStatus = Arrays.stream(Member.Status.values())
                .map(s -> new Slice(s.name(), members.countByMemberStatus(s))).toList();

        return new DashboardCharts(trend, copyStatus, byCategory, memberStatus);
    }

    /** Out at the end of the day: issued on or before it and not yet returned by then. */
    static boolean isOut(Loan loan, LocalDate day) {
        return !loan.getIssueDate().isAfter(day) && (loan.getReturnDate() == null || loan.getReturnDate().isAfter(day));
    }
}
