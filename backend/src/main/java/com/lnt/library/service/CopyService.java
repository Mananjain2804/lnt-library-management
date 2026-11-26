package com.lnt.library.service;

import com.lnt.library.dto.CopyRequest;
import com.lnt.library.model.BookCopy;
import com.lnt.library.repository.BookCopyRepository;
import com.lnt.library.repository.LoanRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CopyService {

    private final BookCopyRepository copies;
    private final LoanRepository loans;
    private final BookService books;
    private final ReservationService reservations;

    public CopyService(BookCopyRepository copies, LoanRepository loans, BookService books, ReservationService reservations) {
        this.copies = copies;
        this.loans = loans;
        this.books = books;
        this.reservations = reservations;
    }

    public List<BookCopy> filter(Long bookId, BookCopy.Status status) {
        return copies.filter(bookId, status);
    }

    public BookCopy get(Long id) {
        return copies.findById(id).orElseThrow(() -> Fail.notFound("Copy", id));
    }

    @Transactional
    public BookCopy create(CopyRequest req) {
        if (req.copyStatus() == BookCopy.Status.ISSUED) {
            throw Fail.conflict("A copy becomes ISSUED only through the issue workflow");
        }
        BookCopy copy = new BookCopy();
        apply(copy, req);
        copies.save(copy); // duplicate accession number -> 409
        offerToHolds(copy);
        return copy;
    }

    /** Rules: ISSUED is owned by issue/return (editing can't set or clear it); a stale version -> 409. */
    @Transactional
    public BookCopy update(Long id, CopyRequest req) {
        books.lock(req.bookId()); // same lock order as circulation: title first
        BookCopy copy = get(id);
        Fail.checkVersion(req.version(), copy.getVersion());
        BookCopy.Status next = req.copyStatus() == null ? copy.getCopyStatus() : req.copyStatus();
        if ((copy.getCopyStatus() == BookCopy.Status.ISSUED) != (next == BookCopy.Status.ISSUED)) {
            throw Fail.conflict("ISSUED status is set by issue/return, not by editing the copy");
        }
        apply(copy, req);
        copies.save(copy);
        offerToHolds(copy);
        return copy;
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
        copy.setBook(books.lock(req.bookId()));
        copy.setAccessionNumber(req.accessionNumber());
        copy.setShelfLocation(req.shelfLocation());
        if (req.copyStatus() != null) {
            copy.setCopyStatus(req.copyStatus());
        }
        copy.setConditionNotes(req.conditionNotes());
    }

    /** A copy that is (again) AVAILABLE starts the pickup window for the next hold on its title. */
    private void offerToHolds(BookCopy copy) {
        if (copy.getCopyStatus() == BookCopy.Status.AVAILABLE) {
            reservations.startPickupWindows(copy.getBook().getBookId());
        }
    }
}
