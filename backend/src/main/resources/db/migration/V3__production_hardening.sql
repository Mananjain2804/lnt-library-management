-- V3: production hardening.
--  * version     : optimistic locking. A PUT carrying an old version gets 409 instead of silently
--                  overwriting another librarian's change (lost update).
--  * created_at / updated_at : audit timestamps, maintained by MySQL itself.
--  * loan.issued_by / returned_by : which staff account performed each circulation step.
--  * loan_number widened: new numbers are LN-0001 style from the id; the insert uses a 32-char placeholder first.
--  * indexes for the hot queries: overdue / dashboard counts and the nightly reservation expiry.

ALTER TABLE book
  ADD COLUMN version    BIGINT   NOT NULL DEFAULT 0,
  ADD COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE member
  ADD COLUMN version    BIGINT   NOT NULL DEFAULT 0,
  ADD COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE book_copy
  ADD COLUMN version    BIGINT   NOT NULL DEFAULT 0,
  ADD COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE loan
  MODIFY COLUMN loan_number VARCHAR(40) NOT NULL,
  ADD COLUMN issued_by   VARCHAR(50) NULL,
  ADD COLUMN returned_by VARCHAR(50) NULL,
  ADD COLUMN version     BIGINT   NOT NULL DEFAULT 0,
  ADD COLUMN created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE reservation
  ADD COLUMN version    BIGINT   NOT NULL DEFAULT 0,
  ADD COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

CREATE INDEX ix_loan_status_due ON loan (loan_status, due_date);
CREATE INDEX ix_reservation_status_expiry ON reservation (reservation_status, expiry_date);
