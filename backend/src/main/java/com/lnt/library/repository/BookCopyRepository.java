package com.lnt.library.repository;

import com.lnt.library.model.BookCopy;
import java.util.List;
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

    boolean existsByBookBookId(Long bookId);

    long countByBookBookIdAndCopyStatus(Long bookId, BookCopy.Status status);

    long countByCopyStatus(BookCopy.Status status);
}
