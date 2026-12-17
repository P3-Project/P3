-- =====================================================================
-- R__test_data: ALL dummy data for development.
-- Repeatable: Flyway reruns this file every time its content changes,
-- always after the V__ files. It wipes the data first, so it can be
-- edited freely without checksum errors or docker wipes.
-- =====================================================================

-- Empty every table and reset all SERIAL ids back to 1
TRUNCATE order_item, customer_order, reservation_table, reservation,
         menu_item, customer, staff, restaurant_table
    RESTART IDENTITY CASCADE;


-- ---------- Tables ----------
-- The real tables at PPSH, placed in the floor plan tool by the group.
-- pos_x and pos_y are grid squares on that area's plan, and are decimal
-- because tables are positioned freely rather than on whole squares. They
-- only compare within one area.

-- Main room: 21 tables, 86 seats
INSERT INTO restaurant_table (table_number, seats, area, pos_x, pos_y) VALUES
    (1, 4, 'main', 9, 19),
    (2, 4, 'main', 2, 19),
    (3, 4, 'main', 2.49, 12.79),
    (4, 6, 'main', 2, 8),
    (5, 4, 'main', 8, 13),
    (6, 4, 'main', 7.98, 8.48),
    (10, 6, 'main', 1, 1),
    (11, 4, 'main', 9, 1),
    (12, 4, 'main', 15.69, 1.01),
    (13, 4, 'main', 27.76, 0.79),
    (14, 4, 'main', 32, 4),
    (15, 4, 'main', 32, 9),
    (16, 4, 'main', 32, 14),
    (17, 4, 'main', 32, 19),
    (18, 4, 'main', 26.69, 18.97),
    (19, 6, 'main', 26.11, 11.65),
    (20, 4, 'main', 26.56, 6.35),
    (21, 2, 'main', 22, 8),
    (22, 2, 'main', 22, 13),
    (23, 4, 'main', 14, 13),
    (24, 4, 'main', 14, 8);

-- By the till: 4 tables, 14 seats
INSERT INTO restaurant_table (table_number, seats, area, pos_x, pos_y) VALUES
    (101, 4, 'counter', 2, 5),
    (102, 4, 'counter', 2, 1),
    (103, 4, 'counter', 15.76, 5.08),
    (104, 2, 'counter', 16.18, 1.83);

-- Terrace: 10 tables, 32 seats
INSERT INTO restaurant_table (table_number, seats, area, pos_x, pos_y) VALUES
    (25, 2, 'terrace', 26.87, 3.43),
    (26, 2, 'terrace', 27, 10),
    (27, 4, 'terrace', 13.89, 3.31),
    (28, 2, 'terrace', 17, 11),
    (29, 4, 'terrace', 12, 10),
    (30, 4, 'terrace', 7, 10),
    (31, 6, 'terrace', 1, 9),
    (32, 2, 'terrace', 8.31, 3.31),
    (33, 2, 'terrace', 3.56, 3.35),
    (35, 4, 'terrace', 21.98, 3.63);

-- By the entrance: 3 tables, 12 seats
INSERT INTO restaurant_table (table_number, seats, area, pos_x, pos_y) VALUES
    (40, 4, 'entrance', 1, 6),
    (41, 4, 'entrance', 5, 6),
    (42, 4, 'entrance', 12, 6);


-- ---------- Staff ----------

INSERT INTO staff (staff_id, staff_number, name, role, active) VALUES
    (1, 'S001', 'Tahir Kayatuz', 'MANAGER', TRUE),
    (2, 'S002', 'Mads Nielsen',  'WAITER',  TRUE),
    (3, 'S003', 'Sara Hansen',   'KITCHEN', TRUE),
    (4, 'S004', 'Omar Ali',      'KITCHEN', TRUE),
    (5, 'S005', 'Bilal Kayatuz', 'KITCHEN', FALSE);

-- ---------- Reservations ----------

-- Covers every status, so the availability query can be checked by hand:
-- cancelled and no_show must release their table again, and reservation 5
-- uses two tables, which is the only row that exercises reservation_table
-- with more than one row per reservation.
INSERT INTO reservation (customer_name, customer_phone, res_date, res_time,
                         number_of_guests, special_request, duration, status) VALUES
    ('Jens Jensen',     '98246566', CURRENT_DATE, '17:00', 4, NULL,            120, 'completed'),  -- 1
    ('Anna Jensen',     '12345678', CURRENT_DATE, '18:00', 2, 'Fødselsdag',    120, 'seated'),     -- 2
    ('Mette Nielsen',   '20304050', CURRENT_DATE, '19:00', 2, NULL,            120, 'booked'),     -- 3
    ('Peter Madsen',    '23334353', CURRENT_DATE, '19:30', 6, NULL,            120, 'cancelled'),  -- 4
    ('Familien Hansen', '24344454', CURRENT_DATE, '20:00', 8, 'Stort selskab', 150, 'booked'),     -- 5
    ('Lars Pedersen',   '25354555', CURRENT_DATE, '18:30', 4, NULL,            120, 'no_show');    -- 6

INSERT INTO reservation_table (reservation_id, table_number) VALUES
    (1, 6),             -- Jens: table 6 (4 seats), already finished
    (2, 21),            -- Anna: table 21 (2 seats), sitting there now
    (3, 22),            -- Mette: table 22 (2 seats)
    (4, 4),             -- Peter: table 4 (6 seats) - cancelled, so table 4 is free
    (5, 19), (5, 20),   -- Familien Hansen: tables 19 + 20 pushed together (6 + 4 seats)
    (6, 12);            -- Lars: table 12 (4 seats) - no-show, so table 12 is free


-- ---------- Orders (one open order per table, like the OrderService requires) ----------

INSERT INTO customer_order (table_number, staff_id) VALUES
    (1, 2),   -- order 1: grill only
    (3, 2),   -- order 2: mixed pizza + grill
    (4, 2),   -- order 3: grill, 12 minutes old (yellow timer)
    (5, 2),   -- order 4: pizza only, 16 minutes old (red timer)
    (13, 2);  -- order 5: mixed, one item NOT sent yet
