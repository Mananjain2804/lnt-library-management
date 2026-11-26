package com.lnt.library.controller;

import com.lnt.library.dto.LoanRequest;
import com.lnt.library.dto.LoanUpdate;
import com.lnt.library.model.Loan;
import com.lnt.library.service.LoanService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/** No DELETE: a loan is closed by returning it (Spring answers DELETE with 405). */
@RestController
@RequestMapping("/api/loans")
public class LoanController {

    private final LoanService service;

    public LoanController(LoanService service) {
        this.service = service;
    }

    @GetMapping
    public List<Loan> list(@RequestParam(required = false) Long memberId,
                           @RequestParam(required = false) Long copyId,
                           @RequestParam(required = false) Loan.Status status,
                           @RequestParam(defaultValue = "false") boolean overdue) {
        return service.filter(memberId, copyId, status, overdue);
    }

    @GetMapping("/{id}")
    public Loan get(@PathVariable Long id) {
        return service.get(id);
    }

    /** Issue a copy to a member. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Loan issue(@Valid @RequestBody LoanRequest req) {
        return service.issue(req);
    }

    /** Renew: change the due date. */
    @PutMapping("/{id}")
    public Loan update(@PathVariable Long id, @Valid @RequestBody LoanUpdate req) {
        return service.updateDueDate(id, req.dueDate());
    }

    @PutMapping("/{id}/return")
    public Loan returnLoan(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean damaged) {
        return service.returnLoan(id, damaged);
    }
}
