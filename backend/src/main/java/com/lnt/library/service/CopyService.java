package com.lnt.library.service;

import com.lnt.library.dto.CopyRequest;
import com.lnt.library.model.BookCopy;
import com.lnt.library.repository.BookCopyRepository;
import com.lnt.library.repository.LoanRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class CopyService {

    private final BookCopyRepository copies;
    private final LoanRepository loans;
    private final BookService books;

    public CopyService(BookCopyRepository copies, LoanRepository loans, BookService books) {
        this.copies = copies;
        this.loans = loans;
        this.books = books;
    }

    public List<BookCopy> filter(Long bookId, BookCopy.Status status) {
        return copies.filter(bookId, status);
    }

    public BookCopy get(Long id) {
        return copies.findById(id).orElseThrow(() -> Fail.notFound("Copy", id));
    }

    public BookCopy create(CopyRequest req) {
        if (req.copyStatus() == BookCopy.Status.ISSUED) {
            throw Fail.conflict("A copy becomes ISSUED only through the issue workflow");
        }
        BookCopy copy = new BookCopy();
        apply(copy, req);
        return copies.save(copy); // duplicate accession number -> 409
    }

    /** Rule: ISSUED is owned by issue/return. Editing can't set it, or clear it. */
    public BookCopy update(Long id, CopyRequest req) {
        BookCopy copy = get(id);
        BookCopy.Status next = req.copyStatus() == null ? copy.getCopyStatus() : req.copyStatus();
        if ((copy.getCopyStatus() == BookCopy.Status.ISSUED) != (next == BookCopy.Status.ISSUED)) {
            throw Fail.conflict("ISSUED status is set by issue/return, not by editing the copy");
        }
        apply(copy, req);
        return copies.save(copy);
    }

    /** Rule: a copy with loan history is kept; mark it LOST or MAINTENANCE instead. */
    public void delete(Long id) {
        get(id);
        if (loans.existsByCopyCopyId(id)) {
            throw Fail.conflict("Copy has loan history; set its status to LOST or MAINTENANCE instead");
        }
        copies.deleteById(id);
    }

    private void apply(BookCopy copy, CopyRequest req) {
        copy.setBook(books.get(req.bookId()));
        copy.setAccessionNumber(req.accessionNumber());
        copy.setShelfLocation(req.shelfLocation());
        if (req.copyStatus() != null) {
            copy.setCopyStatus(req.copyStatus());
        }
        copy.setConditionNotes(req.conditionNotes());
    }
}
