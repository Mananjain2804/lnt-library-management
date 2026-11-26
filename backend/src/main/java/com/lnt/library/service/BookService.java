package com.lnt.library.service;

import com.lnt.library.model.Book;
import com.lnt.library.repository.BookCopyRepository;
import com.lnt.library.repository.BookRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class BookService {

    private final BookRepository books;
    private final BookCopyRepository copies;

    public BookService(BookRepository books, BookCopyRepository copies) {
        this.books = books;
        this.copies = copies;
    }

    public List<Book> search(String q) {
        return books.search(Fail.blankToNull(q));
    }

    public Book get(Long id) {
        return books.findById(id).orElseThrow(() -> Fail.notFound("Book", id));
    }

    /**
     * Row lock on the title (SELECT ... FOR UPDATE) for the rest of the caller's transaction.
     * Every operation that changes a title's availability or hold queue takes this first.
     */
    public Book lock(Long id) {
        return books.lockById(id).orElseThrow(() -> Fail.notFound("Book", id));
    }

    public Book create(Book book) {
        book.setBookId(null); // never let a POST overwrite an existing row
        book.setVersion(0);
        return books.save(book); // duplicate ISBN -> 409 via uq_book_isbn
    }

    /** The body's version must match the stored one, otherwise 409 (someone else saved first). */
    public Book update(Long id, Book book) {
        get(id);
        book.setBookId(id);
        return books.save(book);
    }

    /** Rule: only a title with no copies can be deleted (reservations are blocked by the FK -> 409). */
    public void delete(Long id) {
        get(id);
        if (copies.existsByBookBookId(id)) {
            throw Fail.conflict("Book has copies; delete or retire its copies first");
        }
        books.deleteById(id);
    }
}
