package com.lnt.library.repository;

import com.lnt.library.model.Book;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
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
}
