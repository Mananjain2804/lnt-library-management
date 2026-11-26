-- Library Catalog, Membership and Lending System: MySQL 8 / InnoDB schema
CREATE DATABASE IF NOT EXISTS library;
USE library;

CREATE TABLE book (
  book_id          BIGINT       AUTO_INCREMENT PRIMARY KEY,
  isbn             VARCHAR(17)  NOT NULL,
  title            VARCHAR(200) NOT NULL,
  author_name      VARCHAR(150) NOT NULL,
  publisher        VARCHAR(150),
  category         VARCHAR(80),
  publication_year INT,
  CONSTRAINT uq_book_isbn UNIQUE (isbn)
) ENGINE = InnoDB;

CREATE TABLE member (
  member_id         BIGINT       AUTO_INCREMENT PRIMARY KEY,
  membership_number VARCHAR(20)  NOT NULL,
  full_name         VARCHAR(120) NOT NULL,
  email             VARCHAR(150) NOT NULL,
  phone             VARCHAR(15),
  join_date         DATE         NOT NULL,
  member_status     ENUM('ACTIVE','SUSPENDED','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  CONSTRAINT uq_member_number UNIQUE (membership_number),
  CONSTRAINT uq_member_email  UNIQUE (email)
) ENGINE = InnoDB;

CREATE TABLE book_copy (
  copy_id          BIGINT      AUTO_INCREMENT PRIMARY KEY,
  book_id          BIGINT      NOT NULL,
  accession_number VARCHAR(30) NOT NULL,
  shelf_location   VARCHAR(50),
  copy_status      ENUM('AVAILABLE','ISSUED','MAINTENANCE','LOST') NOT NULL DEFAULT 'AVAILABLE',
  condition_notes  VARCHAR(255),
  CONSTRAINT uq_copy_accession UNIQUE (accession_number),
  CONSTRAINT fk_copy_book FOREIGN KEY (book_id) REFERENCES book (book_id)
) ENGINE = InnoDB;

CREATE TABLE loan (
  loan_id     BIGINT      AUTO_INCREMENT PRIMARY KEY,
  loan_number VARCHAR(30) NOT NULL,
  copy_id     BIGINT      NOT NULL,
  member_id   BIGINT      NOT NULL,
  issue_date  DATE        NOT NULL,
  due_date    DATE        NOT NULL,
  return_date DATE        NULL,          -- optional: set only when returned
  loan_status ENUM('ACTIVE','RETURNED') NOT NULL DEFAULT 'ACTIVE',
  -- One ACTIVE loan per copy. NULL once returned; UNIQUE allows many NULLs.
  active_copy_id BIGINT AS (IF(loan_status = 'ACTIVE', copy_id, NULL)) STORED,
  CONSTRAINT uq_loan_number      UNIQUE (loan_number),
  CONSTRAINT uq_loan_active_copy UNIQUE (active_copy_id),
  CONSTRAINT fk_loan_copy   FOREIGN KEY (copy_id)   REFERENCES book_copy (copy_id),
  CONSTRAINT fk_loan_member FOREIGN KEY (member_id) REFERENCES member (member_id),
  CONSTRAINT chk_loan_dates CHECK (due_date >= issue_date AND (return_date IS NULL OR return_date >= issue_date))
) ENGINE = InnoDB;

CREATE TABLE reservation (
  reservation_id     BIGINT AUTO_INCREMENT PRIMARY KEY,
  book_id            BIGINT NOT NULL,
  member_id          BIGINT NOT NULL,
  reservation_date   DATE   NOT NULL,
  expiry_date        DATE   NOT NULL,
  reservation_status ENUM('ACTIVE','FULFILLED','CANCELLED','EXPIRED') NOT NULL DEFAULT 'ACTIVE',
  -- One ACTIVE reservation per member per title.
  active_key VARCHAR(41) AS (IF(reservation_status = 'ACTIVE', CONCAT(book_id, '-', member_id), NULL)) STORED,
  CONSTRAINT uq_reservation_active UNIQUE (active_key),
  CONSTRAINT fk_res_book   FOREIGN KEY (book_id)   REFERENCES book (book_id),
  CONSTRAINT fk_res_member FOREIGN KEY (member_id) REFERENCES member (member_id),
  CONSTRAINT chk_res_dates CHECK (expiry_date >= reservation_date)
) ENGINE = InnoDB;
