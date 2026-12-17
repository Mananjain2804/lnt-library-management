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

    /** Staff usernames from when the app had sign-in; null on newer loans and on loans before V3. */
    private String issuedBy;
    private String returnedBy;

    /** Serialized as "overdue" in JSON. */
    public boolean isOverdue() {
        return loanStatus == Status.ACTIVE && dueDate.isBefore(LocalDate.now());
    }

    /** Optimistic lock: a PUT carrying an older version is rejected with 409. */
    @Version
    private long version;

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
    public String getIssuedBy() { return issuedBy; }
    public void setIssuedBy(String issuedBy) { this.issuedBy = issuedBy; }
    public String getReturnedBy() { return returnedBy; }
    public void setReturnedBy(String returnedBy) { this.returnedBy = returnedBy; }
    public long getVersion() { return version; }
    public void setVersion(long version) { this.version = version; }
}
