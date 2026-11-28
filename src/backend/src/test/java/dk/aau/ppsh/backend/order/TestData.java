package dk.aau.ppsh.backend.order;

import dk.aau.ppsh.backend.menu.MenuItem;
import dk.aau.ppsh.backend.order.OrderItem;
import dk.aau.ppsh.backend.order.RestaurantOrder;
import dk.aau.ppsh.backend.staff.Staff;
import dk.aau.ppsh.backend.tables.RestaurantTable;

import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

/**
 * Builds Staff, tables, menu items and orders for unit tests, without a database.
 * Uses reflect, so the tests don't depend on which setters/constructors the entities have.
 */
final class TestData {
    // Field names of ids and relations. If a test fails with "TestData: no field...", fix the name here.
    static final String ORDER_ID = "orderId";
    static final String ORDER_TABLE = "restaurantTable";
    static final String ORDER_WAITER = "waiter";
    static final String ORDER_ITEMS = "items";
    static final String ITEM_ID = "orderItemId";
    static final String ITEM_ORDER = "restaurantOrder";
    static final String ITEM_MENU = "menuItem";

    /** Fixed "now", so no test depends on the real clock. */
    static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 1, 18, 0);

    private TestData() {}

    // --- Staff ---
    static Staff waiter(int id) { return staff(id, "WAITER", true); }
    static Staff kitchen(int id) { return staff(id, "KITCHEN", true); }

    static Staff staff(int id, String role, boolean active) {
        Staff s = create(Staff.class);
        set(s, "staffId", id);
        set(s, "staffNumber", String.format("S%03d", id)); // e.g. "S002"
        set(s, "name", "Test " + role.toLowerCase());
        set(s, "role", role);
        set(s, "active", active);
        return s;
    }

    // --- Tables ---
    static RestaurantTable table(int number) {
        RestaurantTable t = create(RestaurantTable.class);
        set(t, "tableNumber", number);
        set(t, "seats", 4);
        return t;
    }

    // --- Menu ---
    static MenuItem dish(int id, String dishNumber, String name, int price, String station){
        MenuItem m = create(MenuItem.class);
        set(m, "itemId", id);
        set(m, "dishNumber", dishNumber);
        set(m, "name", name);
        set(m, "price", price);
        set(m, "station", station);
        set(m, "outOfStock", false);
        set(m, "category", "Test");
        return m;
    }

    static MenuItem pizza(int id) { return dish(id, String.valueOf(id), "Pizza " + id, 85, "PIZZA"); }
    static MenuItem steak(int id) { return dish(id, String.valueOf(id), "Bøf " + id, 85, "GRILL"); }

    static MenuItem soldOut(MenuItem dish) { set(dish, "outOfStock", true); return dish; }

    // --- Orders ---

    /** An open order: created now, not closed, not cancelled, no items. */
    static RestaurantOrder openOrder(int id, RestaurantTable table, Staff waiter) {
        RestaurantOrder o = create(RestaurantOrder.class);
        set(o, ORDER_ID, id);
        set(o, ORDER_TABLE, table);
        set(o, ORDER_WAITER, waiter);
        set(o, "createdAt", NOW);
        return o;
    }

    /** An unsent line on the order. It's also added to the order's items list. */
    @SuppressWarnings("unchecked")
    static OrderItem line(int id, RestaurantOrder order, MenuItem dish, int quantity, String note) {
        OrderItem item = create(OrderItem.class);
        set(item, ITEM_ID, id);
        set(item, ITEM_ORDER, order);
        set(item, ITEM_MENU, dish);
        set(item, "quantity", quantity);
        set(item, "note", note);
        set(item, "completed", false);

        // Add to the order's collection (create it if the entity doesn't initialize it)
        Collection<Object> items = (Collection<Object>) get(order, ORDER_ITEMS);
        if(items == null) {
            Class<?> type = field(order.getClass(), ORDER_ITEMS).getType();
            items = Set.class.isAssignableFrom(type) ? new HashSet<>() : new ArrayList<>();
            set(order, ORDER_ITEMS, items);
        }
        items.add(item);
        return item;
    }

    static OrderItem sent(OrderItem item, LocalDateTime at)   { set(item, "sentAt", at);   return item; }
    static OrderItem voided(OrderItem item, LocalDateTime at) { set(item, "voidedAt", at); return item; }

    // --- Reflection helpers ---

    /** Creates an entity through its no-arg constructor (JPA requires one). */
    static <T> T create (Class<T> type){
        try {
            Constructor<T> c = type.getDeclaredConstructor();
            c.setAccessible(true);
            return c.newInstance();
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("TestData: cannot create " + type.getSimpleName(), e);
        }
    }

    /** Sets a field, converting int -> Long/Integer, String -> Enum, LocalDateTime -> Instant etc. */
    static void set(Object target, String name, Object value) {
        try {
            Field f = field(target.getClass(), name);
            f.setAccessible(true);
            f.set(target, convert(value, f.getType()));
        } catch (IllegalAccessException e) {
            throw new IllegalStateException(e);
        }
    }

    static Object get(Object target, String name) {
    try {
        Field f = field(target.getClass(), name);
        f.setAccessible(true);
        return f.get(target);
    } catch (IllegalAccessException e) {
        throw new IllegalStateException(e);
    }
    }

    private static Field field(Class<?> type, String name) {
        for (Class<?> c = type; c != null; c = c.getSuperclass()) {
            try { return c.getDeclaredField(name); } catch (NoSuchFieldException ignored) {}
        }
        throw new IllegalStateException("TestData: no field '" + name + "' on " + type.getSimpleName());
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    private static Object convert(Object value, Class<?> type) {
        if (value == null || type.isInstance(value)) return value;
        if (value instanceof Number n) {
            if (type == Long.class || type == long.class)       return n.longValue();
            if (type == Integer.class || type == int.class)     return n.intValue();
            if (type == BigDecimal.class)                       return BigDecimal.valueOf(n.longValue());
        }
        if (value instanceof String s && type.isEnum())         return Enum.valueOf((Class) type, s);
        if (value instanceof LocalDateTime t) {
            ZonedDateTime z = t.atZone(ZoneId.of("Europe/Copenhagen"));
            if (type == Instant.class)        return z.toInstant();
            if (type == OffsetDateTime.class) return z.toOffsetDateTime();
            if (type == ZonedDateTime.class)  return z;
        }
        return value; // e.g. Boolean into a boolean field
    }
}