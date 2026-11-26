-- V2: sample data (demo only; production deployments set spring.flyway.locations=classpath:db/migration to skip it).
-- Dates are relative to the day the script runs, so one loan is always overdue.

INSERT INTO book (isbn, title, author_name, publisher, category, publication_year) VALUES
  ('9780132350884', 'Clean Code',                  'Robert C. Martin',              'Prentice Hall',   'Software',    2008),
  ('9780135957059', 'The Pragmatic Programmer',    'David Thomas, Andrew Hunt',     'Addison-Wesley',  'Software',    2019),
  ('9780262046305', 'Introduction to Algorithms',  'Thomas H. Cormen et al.',       'MIT Press',       'Computer Science', 2022),
  ('9788173711466', 'Wings of Fire',               'A. P. J. Abdul Kalam',          'Universities Press', 'Biography', 1999),
  ('9780078022159', 'Database System Concepts',    'Abraham Silberschatz et al.',   'McGraw Hill',     'Computer Science', 2019);

INSERT INTO member (membership_number, full_name, email, phone, join_date, member_status) VALUES
  ('M-1001', 'Aarav Shah',  'aarav.shah@example.com',  '9800000001', CURDATE() - INTERVAL 120 DAY, 'ACTIVE'),
  ('M-1002', 'Priya Nair',  'priya.nair@example.com',  '9800000002', CURDATE() - INTERVAL 90 DAY,  'ACTIVE'),
  ('M-1003', 'Rahul Verma', 'rahul.verma@example.com', '9800000003', CURDATE() - INTERVAL 60 DAY,  'ACTIVE'),
  ('M-1004', 'Sneha Iyer',  'sneha.iyer@example.com',  '9800000004', CURDATE() - INTERVAL 30 DAY,  'SUSPENDED');

INSERT INTO book_copy (book_id, accession_number, shelf_location, copy_status, condition_notes) VALUES
  (1, 'ACC-0001', 'A1-01', 'AVAILABLE',   'Good'),
  (1, 'ACC-0002', 'A1-01', 'ISSUED',      'Good'),
  (2, 'ACC-0003', 'A1-02', 'ISSUED',      'Minor wear'),
  (3, 'ACC-0004', 'B2-05', 'AVAILABLE',   'Good'),
  (3, 'ACC-0005', 'B2-05', 'MAINTENANCE', 'Spine repair'),
  (4, 'ACC-0006', 'C3-10', 'AVAILABLE',   'Good'),
  (5, 'ACC-0007', 'B2-07', 'AVAILABLE',   'New');

INSERT INTO loan (loan_number, copy_id, member_id, issue_date, due_date, return_date, loan_status) VALUES
  ('LN-0001', 2, 1, CURDATE() - INTERVAL 3 DAY,  CURDATE() + INTERVAL 11 DAY, NULL,                        'ACTIVE'),
  ('LN-0002', 3, 3, CURDATE() - INTERVAL 20 DAY, CURDATE() - INTERVAL 6 DAY,  NULL,                        'ACTIVE'),
  ('LN-0003', 6, 2, CURDATE() - INTERVAL 30 DAY, CURDATE() - INTERVAL 16 DAY, CURDATE() - INTERVAL 18 DAY, 'RETURNED');

-- The Pragmatic Programmer has no available copy, so Priya reserved it.
INSERT INTO reservation (book_id, member_id, reservation_date, expiry_date, reservation_status) VALUES
  (2, 2, CURDATE() - INTERVAL 1 DAY, CURDATE() + INTERVAL 6 DAY, 'ACTIVE');
