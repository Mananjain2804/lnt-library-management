package com.lnt.library.repository;

import com.lnt.library.model.BookCopy;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface BookCopyRepository extends JpaRepository<BookCopy, Long> {

    /** Null filters are ignored. */
    @Query("""
            select c from BookCopy c
            where (:bookId is null or c.book.bookId = :bookId)
              and (:status is null or c.copyStatus = :status)
            order by c.accessionNumber""")
    List<BookCopy> filter(Long bookId, BookCopy.Status status);

    /** Just the title id, without loading the copy, so the title lock can be taken before the copy is read. */
    @Query("select c.book.bookId from BookCopy c where c.copyId = :copyId")
    Optional<Long> findBookId(Long copyId);

    boolean existsByBookBookId(Long bookId);

    long countByBookBookIdAndCopyStatus(Long bookId, BookCopy.Status status);

    long countByCopyStatus(BookCopy.Status status);
}
