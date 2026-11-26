package com.lnt.library.model;

import jakarta.persistence.*;
import java.time.LocalDate;

/** One copy issued to one member. Overdue is derived, not stored. */
@Entity
public class Loan {

    public enum Status { ACTIVE, RETURNED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long loanId;

    private String loanNumber;

    @ManyToOne(optional = false)
    @JoinColumn(name = "copy_id")
    private BookCopy copy;

    @ManyToOne(optional = false)
    @JoinColumn(name = "member_id")
    private Member member;

    private LocalDate issueDate;
    private LocalDate dueDate;
    private LocalDate returnDate;

    @Enumerated(EnumType.STRING)
    private Status loanStatus = Status.ACTIVE;

    /** Serialized as "overdue" in JSON. */
    public boolean isOverdue() {
        return loanStatus == Status.ACTIVE && dueDate.isBefore(LocalDate.now());
    }

    public Long getLoanId() { return loanId; }
    public void setLoanId(Long loanId) { this.loanId = loanId; }
    public String getLoanNumber() { return loanNumber; }
    public void setLoanNumber(String loanNumber) { this.loanNumber = loanNumber; }
    public BookCopy getCopy() { return copy; }
    public void setCopy(BookCopy copy) { this.copy = copy; }
    public Member getMember() { return member; }
    public void setMember(Member member) { this.member = member; }
    public LocalDate getIssueDate() { return issueDate; }
    public void setIssueDate(LocalDate issueDate) { this.issueDate = issueDate; }
    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
    public LocalDate getReturnDate() { return returnDate; }
    public void setReturnDate(LocalDate returnDate) { this.returnDate = returnDate; }
    public Status getLoanStatus() { return loanStatus; }
    public void setLoanStatus(Status loanStatus) { this.loanStatus = loanStatus; }
}
