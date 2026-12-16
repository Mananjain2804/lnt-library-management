package com.lnt.library.controller;

import com.lnt.library.dto.DashboardCharts;
import com.lnt.library.dto.DashboardStats;
import com.lnt.library.service.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DashboardController {

    private final DashboardService service;

    public DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping("/api/dashboard")
    public DashboardStats stats() {
        return service.stats();
    }

    @GetMapping("/api/dashboard/charts")
    public DashboardCharts charts() {
        return service.charts();
    }
}
