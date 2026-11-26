package com.lnt.library;

import java.util.TimeZone;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class LibraryApplication {

	public static void main(String[] args) {
		// "Today", due dates and overdue checks use the library's time zone, not the server's.
		TimeZone.setDefault(TimeZone.getTimeZone(System.getenv().getOrDefault("LIBRARY_TIME_ZONE", "Asia/Kolkata")));
		SpringApplication.run(LibraryApplication.class, args);
	}

}
