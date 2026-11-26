package com.lnt.library.repository;

import com.lnt.library.model.Loan;
import java.time.LocalDate;
import java.util.List;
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

    long countByLoanStatus(Loan.Status status);

    long countByLoanStatusAndDueDateBefore(Loan.Status status, LocalDate date);

    boolean existsByCopyCopyId(Long copyId);

    boolean existsByMemberMemberIdAndLoanStatus(Long memberId, Loan.Status status);
}
