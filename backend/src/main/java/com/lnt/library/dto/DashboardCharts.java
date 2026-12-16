package com.lnt.library.dto;

import java.time.LocalDate;
import java.util.List;

/** GET /api/dashboard/charts */
public record DashboardCharts(List<Day> loanTrend, List<Slice> copyStatus, List<Slice> loansByCategory,
                              List<Slice> memberStatus) {

    /** Loans out, and how many of them were overdue, at the end of one day. */
    public record Day(LocalDate date, long onLoan, long overdue) {
    }

    public record Slice(String label, long count) {
    }
}
