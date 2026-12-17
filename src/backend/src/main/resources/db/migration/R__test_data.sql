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
-- PPSH's real tables and seats. Where each table stands (Indenfor, Kasseområdet,
-- Terrassen, Indgangsområdet) is only drawn in the frontend (features/tables/tableLayout.ts).
INSERT INTO restaurant_table (table_number, seats) VALUES
    -- Indenfor
    (1, 4), (2, 4), (3, 4), (4, 6), (5, 4), (6, 4),
    (10, 6), (11, 4), (12, 4), (13, 4), (14, 4), (15, 4), (16, 4), (17, 4),
    (18, 4), (19, 6), (20, 4), (21, 2), (22, 2), (23, 4), (24, 4),
    -- Kasseområdet
    (101, 4), (102, 4), (103, 4), (104, 2),
    -- Terrassen
    (25, 2), (26, 2), (27, 4), (28, 2), (29, 4), (30, 4), (31, 6), (32, 2), (33, 2), (35, 4),
    -- Indgangsområdet
    (40, 4), (41, 4), (42, 4);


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
    (1, 6),            -- Jens: table 6 (4 seats), already finished
    (2, 21),           -- Anna: table 21 (2 seats), sitting there now
    (3, 22),           -- Mette: table 22 (2 seats)
    (4, 10),           -- Peter: table 10 (6 seats) - cancelled, so table 10 is free
    (5, 19), (5, 20),  -- Familien Hansen: tables 19 + 20 pushed together (6 + 4 seats)
    (6, 23);           -- Lars: table 23 (4 seats) - no-show, so table 23 is free


-- ---------- Orders (one open order per table, like the OrderService requires) ----------
-- No orders here on purpose. The dishes are loaded by MenuDataLoader (Java) after Flyway has run,
-- so this file can't know their ids. TestOrderSeeder creates the test orders with their dishes
-- instead (tables 1, 3, 4, 5 and 12), and only when there are no orders at all.
INSERT INTO customer_order (table_number, staff_id) VALUES
    (1, 2),   -- order 1: grill only
    (3, 2),   -- order 2: mixed pizza + grill
    (4, 2),   -- order 3: grill, 12 minutes old (yellow timer)
    (5, 2),   -- order 4: pizza only, 16 minutes old (red timer)
    (12, 2);  -- order 5: mixed, one item NOT sent yet