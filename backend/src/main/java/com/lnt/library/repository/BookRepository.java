package com.lnt.library.repository;

import com.lnt.library.model.Book;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface BookRepository extends JpaRepository<Book, Long> {

    /** q == null returns everything. Matches title, author, ISBN or category. */
    @Query("""
            select b from Book b
            where :q is null
               or lower(b.title) like lower(concat('%', :q, '%'))
               or lower(b.authorName) like lower(concat('%', :q, '%'))
               or b.isbn like concat('%', :q, '%')
               or lower(b.category) like lower(concat('%', :q, '%'))
            order by b.title""")
    List<Book> search(String q);

    /** [category, loan count] for every category, including ones never borrowed; most borrowed first. */
    @Query("""
            select b.category, count(l) from Book b
            left join BookCopy c on c.book = b
            left join Loan l on l.copy = c
            group by b.category
            order by count(l) desc, b.category""")
    List<Object[]> loansByCategory();

    /**
     * SELECT ... FOR UPDATE on the title. Every issue / return / renew / reserve on a title takes this lock first,
     * so the availability and reservation counts those rules depend on cannot change underneath them.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Book b where b.bookId = :id")
    Optional<Book> lockById(Long id);
}
