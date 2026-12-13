-- V6: where each table physically stands.
-- The reservation screen draws a floor plan from this, so a waiter can tap a
-- table instead of picking a number from a list.
--   main      the main dining room
--   counter   the tables by the till
--   terrace   outside, on the terrace
--   entrance  outside, by the entrance
-- pos_x and pos_y are grid squares, not pixels or metres. They only compare
-- within the same area: a table in the main room and one on the terrace are
-- never neighbours, whatever their coordinates say.

ALTER TABLE restaurant_table
    ADD COLUMN area  VARCHAR(16) NOT NULL DEFAULT 'main',
    ADD COLUMN pos_x INTEGER,
    ADD COLUMN pos_y INTEGER;

ALTER TABLE restaurant_table
    ADD CONSTRAINT restaurant_table_area_check
    CHECK (area IN ('main', 'counter', 'terrace', 'entrance'));
