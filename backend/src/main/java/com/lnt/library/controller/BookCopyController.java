package com.lnt.library.controller;

import com.lnt.library.dto.CopyRequest;
import com.lnt.library.model.BookCopy;
import com.lnt.library.service.CopyService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/book-copies")
public class BookCopyController {

    private final CopyService service;

    public BookCopyController(CopyService service) {
        this.service = service;
    }

    @GetMapping
    public List<BookCopy> list(@RequestParam(required = false) Long bookId,
                               @RequestParam(required = false) BookCopy.Status status) {
        return service.filter(bookId, status);
    }

    @GetMapping("/{id}")
    public BookCopy get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookCopy create(@Valid @RequestBody CopyRequest req) {
        return service.create(req);
    }

    @PutMapping("/{id}")
    public BookCopy update(@PathVariable Long id, @Valid @RequestBody CopyRequest req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
