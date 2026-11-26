package com.lnt.library.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;

/** A catalogue title. One book has many physical copies (BookCopy). */
@Entity
public class Book {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long bookId;

    @NotBlank
    @Pattern(regexp = "\\d{9}[\\dX]|\\d{13}", message = "ISBN must be 10 or 13 digits, no hyphens")
    private String isbn;

    @NotBlank @Size(max = 200)
    private String title;

    @NotBlank @Size(max = 150)
    private String authorName;

    @Size(max = 150)
    private String publisher;

    @Size(max = 80)
    private String category;

    @Min(value = 1450, message = "Publication year looks too early")
    @Max(value = 2100, message = "Publication year looks too late")
    private Integer publicationYear;

    /** Optimistic lock: a PUT carrying an older version is rejected with 409. */
    @Version
    private long version;

    public Long getBookId() { return bookId; }
    public void setBookId(Long bookId) { this.bookId = bookId; }
    public String getIsbn() { return isbn; }
    public void setIsbn(String isbn) { this.isbn = isbn; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getAuthorName() { return authorName; }
    public void setAuthorName(String authorName) { this.authorName = authorName; }
    public String getPublisher() { return publisher; }
    public void setPublisher(String publisher) { this.publisher = publisher; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public Integer getPublicationYear() { return publicationYear; }
    public void setPublicationYear(Integer publicationYear) { this.publicationYear = publicationYear; }
    public long getVersion() { return version; }
    public void setVersion(long version) { this.version = version; }
}
