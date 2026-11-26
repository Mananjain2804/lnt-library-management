package com.lnt.library.model;

import jakarta.persistence.*;

/** One physical copy of a Book. Validation lives on CopyRequest (the API body). */
@Entity
public class BookCopy {

    public enum Status { AVAILABLE, ISSUED, MAINTENANCE, LOST }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long copyId;

    @ManyToOne(optional = false)
    @JoinColumn(name = "book_id")
    private Book book;

    private String accessionNumber;
    private String shelfLocation;

    @Enumerated(EnumType.STRING)
    private Status copyStatus = Status.AVAILABLE;

    private String conditionNotes;

    /** Optimistic lock: a PUT carrying an older version is rejected with 409. */
    @Version
    private long version;

    public Long getCopyId() { return copyId; }
    public void setCopyId(Long copyId) { this.copyId = copyId; }
    public Book getBook() { return book; }
    public void setBook(Book book) { this.book = book; }
    public String getAccessionNumber() { return accessionNumber; }
    public void setAccessionNumber(String accessionNumber) { this.accessionNumber = accessionNumber; }
    public String getShelfLocation() { return shelfLocation; }
    public void setShelfLocation(String shelfLocation) { this.shelfLocation = shelfLocation; }
    public Status getCopyStatus() { return copyStatus; }
    public void setCopyStatus(Status copyStatus) { this.copyStatus = copyStatus; }
    public String getConditionNotes() { return conditionNotes; }
    public void setConditionNotes(String conditionNotes) { this.conditionNotes = conditionNotes; }
    public long getVersion() { return version; }
    public void setVersion(long version) { this.version = version; }
}
