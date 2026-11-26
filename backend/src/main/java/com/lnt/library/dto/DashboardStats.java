package com.lnt.library.dto;

/** GET /api/dashboard */
public record DashboardStats(
        long totalBooks,
        long totalCopies,
        long availableCopies,
        long activeLoans,
        long overdueLoans,
        long activeMembers,
        long activeReservations) {
}
