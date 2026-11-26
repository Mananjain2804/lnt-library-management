package com.lnt.library.model;

import jakarta.persistence.*;
import java.time.LocalDate;

/** A member's hold on a title when no copy is available. */
@Entity
public class Reservation {

    public enum Status { ACTIVE, FULFILLED, CANCELLED, EXPIRED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long reservationId;

    @ManyToOne(optional = false)
    @JoinColumn(name = "book_id")
    private Book book;

    @ManyToOne(optional = false)
    @JoinColumn(name = "member_id")
    private Member member;

    private LocalDate reservationDate;
    private LocalDate expiryDate;

    @Enumerated(EnumType.STRING)
    private Status reservationStatus = Status.ACTIVE;

    /** Optimistic lock: a PUT carrying an older version is rejected with 409. */
    @Version
    private long version;

    public Long getReservationId() { return reservationId; }
    public void setReservationId(Long reservationId) { this.reservationId = reservationId; }
    public Book getBook() { return book; }
    public void setBook(Book book) { this.book = book; }
    public Member getMember() { return member; }
    public void setMember(Member member) { this.member = member; }
    public LocalDate getReservationDate() { return reservationDate; }
    public void setReservationDate(LocalDate reservationDate) { this.reservationDate = reservationDate; }
    public LocalDate getExpiryDate() { return expiryDate; }
    public void setExpiryDate(LocalDate expiryDate) { this.expiryDate = expiryDate; }
    public Status getReservationStatus() { return reservationStatus; }
    public void setReservationStatus(Status reservationStatus) { this.reservationStatus = reservationStatus; }
    public long getVersion() { return version; }
    public void setVersion(long version) { this.version = version; }
}
