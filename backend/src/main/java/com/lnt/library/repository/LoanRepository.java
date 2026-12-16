package com.lnt.library.repository;

import com.lnt.library.model.Loan;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface LoanRepository extends JpaRepository<Loan, Long> {

    /** Null filters are ignored. */
    @Query("""
            select l from Loan l
            where (:memberId is null or l.member.memberId = :memberId)
              and (:copyId is null or l.copy.copyId = :copyId)
              and (:status is null or l.loanStatus = :status)
            order by l.issueDate desc, l.loanId desc""")
    List<Loan> filter(Long memberId, Long copyId, Loan.Status status);

    /** Just the title id, without loading the loan, so the title lock can be taken before the loan is read. */
    @Query("select l.copy.book.bookId from Loan l where l.loanId = :loanId")
    Optional<Long> findBookId(Long loanId);

    /** Loans that were out on at least one day between from and to (both inclusive). */
    @Query("select l from Loan l where l.issueDate <= :to and (l.returnDate is null or l.returnDate > :from)")
    List<Loan> outBetween(LocalDate from, LocalDate to);

    long countByLoanStatus(Loan.Status status);

    long countByLoanStatusAndDueDateBefore(Loan.Status status, LocalDate date);

    long countByMemberMemberIdAndLoanStatus(Long memberId, Loan.Status status);

    boolean existsByMemberMemberIdAndLoanStatusAndDueDateBefore(Long memberId, Loan.Status status, LocalDate date);

    boolean existsByCopyCopyId(Long copyId);

    boolean existsByMemberMemberIdAndLoanStatus(Long memberId, Loan.Status status);
}
