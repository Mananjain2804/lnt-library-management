package com.lnt.library.repository;

import com.lnt.library.model.Reservation;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    /** Null filters are ignored. */
    @Query("""
            select r from Reservation r
            where (:memberId is null or r.member.memberId = :memberId)
              and (:bookId is null or r.book.bookId = :bookId)
              and (:status is null or r.reservationStatus = :status)
            order by r.reservationDate desc, r.reservationId desc""")
    List<Reservation> filter(Long memberId, Long bookId, Reservation.Status status);

    /** The hold queue for a title, first come first served. */
    List<Reservation> findByBookBookIdAndReservationStatusOrderByReservationDateAscReservationIdAsc(Long bookId, Reservation.Status status);

    List<Reservation> findByMemberMemberIdAndReservationStatus(Long memberId, Reservation.Status status);

    List<Reservation> findByReservationStatusAndExpiryDateBefore(Reservation.Status status, LocalDate date);

    boolean existsByBookBookIdAndMemberMemberIdAndReservationStatus(Long bookId, Long memberId, Reservation.Status status);

    Optional<Reservation> findFirstByBookBookIdAndMemberMemberIdAndReservationStatus(Long bookId, Long memberId, Reservation.Status status);

    long countByBookBookIdAndReservationStatus(Long bookId, Reservation.Status status);

    /** Holds on a title by anyone other than this member. */
    long countByBookBookIdAndMemberMemberIdNotAndReservationStatus(Long bookId, Long memberId, Reservation.Status status);

    long countByReservationStatus(Reservation.Status status);
}
