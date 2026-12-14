-- Changes for the manager's page and for recording who did what (C.2, C.3, C.4).

-- Who registered a reservation (C.2). NULL for reservations made before this version.
ALTER TABLE reservation
    ADD COLUMN staff_id INTEGER REFERENCES staff(staff_id);

-- A removed dish is hidden, not deleted: old orders still point to it (order_item.item_id),
-- and the statistics still count it.
ALTER TABLE menu_item
    ADD COLUMN archived BOOLEAN NOT NULL DEFAULT FALSE;

-- The price a dish had WHEN it was ordered. Without it, changing a price on the menu
-- would also change the totals of old orders and the revenue in the statistics.
-- Existing lines get today's menu price, then the column becomes required.
ALTER TABLE order_item
    ADD COLUMN unit_price INTEGER;

UPDATE order_item oi
SET unit_price = m.price
FROM menu_item m
WHERE m.item_id = oi.item_id;

ALTER TABLE order_item
    ALTER COLUMN unit_price SET NOT NULL,
    ADD CONSTRAINT order_item_unit_price_check CHECK (unit_price >= 0);
