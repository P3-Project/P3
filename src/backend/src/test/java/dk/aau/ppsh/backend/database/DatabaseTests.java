package dk.aau.ppsh.backend.database;

import dk.aau.ppsh.backend.order.OrderItem;
import dk.aau.ppsh.backend.order.OrderItemRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

// Database tests D1-D4 against a real PostgreSQL 18 container (Testcontainers).
@SpringBootTest
class DatabaseTests {

    @TestConfiguration(proxyBeanMethods = false)
    static class ContainerConfig {
        @Bean
        @ServiceConnection
        PostgreSQLContainer postgres() {
            return new PostgreSQLContainer("postgres:18");
        }
    }

    @Autowired JdbcTemplate jdbc;
    @Autowired OrderItemRepository orderItems;

    // Empty the database and add a table, a waiter and a dish
    @BeforeEach
    void resetData() {
        jdbc.execute("TRUNCATE order_item, customer_order, menu_item, staff, restaurant_table RESTART IDENTITY CASCADE");
        jdbc.update("INSERT INTO restaurant_table (table_number, seats) VALUES (1, 4), (2, 4), (3, 4)");
        jdbc.update("INSERT INTO staff (staff_id, staff_number, name, role) VALUES (1, 'S001', 'Waiter', 'WAITER')");
        jdbc.update("INSERT INTO menu_item (item_id, name, price, station, category) VALUES (1, 'Margherita', 80, 'PIZZA', 'Pizza')");
    }

    // D1: the kitchen query excludes closed, cancelled and completed, oldest first
    @Test
    void d1_kitchenQuery() {
        jdbc.update("""
            INSERT INTO customer_order (order_id, table_number, staff_id, closed_at, cancelled_at) VALUES
              (1, 1, 1, NULL, NULL), (2, 2, 1, now(), NULL), (3, 3, 1, NULL, now())""");
        jdbc.update("""
            INSERT INTO order_item (order_item_id, order_id, item_id, quantity, unit_price, sent_at, completed) VALUES
              (1, 1, 1, 1, 80, now() - interval '5 minutes',  FALSE),   -- pending, newer
              (2, 1, 1, 1, 80, now() - interval '10 minutes', FALSE),   -- pending, older
              (3, 1, 1, 1, 80, now() - interval '8 minutes',  TRUE),    -- completed
              (4, 2, 1, 1, 80, now() - interval '8 minutes',  FALSE),   -- closed order
              (5, 3, 1, 1, 80, now() - interval '8 minutes',  FALSE)    -- cancelled order""");

        List<Integer> ids = orderItems.findPendingForKitchen().stream().map(OrderItem::getOrderItemId).toList();

        assertEquals(List.of(2, 1), ids);
    }

    // D2: only unacknowledged cancellations are returned
    @Test
    void d2_unacknowledgedVoids() {
        jdbc.update("INSERT INTO customer_order (order_id, table_number, staff_id) VALUES (1, 1, 1)");
        jdbc.update("""
            INSERT INTO order_item (order_item_id, order_id, item_id, quantity, unit_price, sent_at, voided_at, void_acknowledged) VALUES
              (1, 1, 1, 1, 80, now() - interval '20 minutes', now() - interval '5 minutes', FALSE),  -- not confirmed
              (2, 1, 1, 1, 80, now() - interval '20 minutes', now() - interval '5 minutes', TRUE),   -- confirmed
              (3, 1, 1, 1, 80, now() - interval '20 minutes', NULL,                         FALSE)   -- not cancelled""");

        List<Integer> ids = orderItems.findUnacknowledgedVoids().stream().map(OrderItem::getOrderItemId).toList();

        assertEquals(List.of(1), ids);
    }

    // D3: the CHECK rules reject invalid values
    @Test
    void d3_checkRules() {
        jdbc.update("INSERT INTO customer_order (order_id, table_number, staff_id) VALUES (1, 1, 1)");

        rejects("INSERT INTO staff (staff_id, staff_number, name, role) VALUES (2, 'S002', 'X', 'CHEF')", "staff_role_check");
        rejects("INSERT INTO restaurant_table (table_number, seats) VALUES (9, 0)", "restaurant_table_seats_check");
        rejects("INSERT INTO order_item (order_id, item_id, quantity, unit_price) VALUES (1, 1, 0, 80)", "order_item_quantity_check");
    }

    private void rejects(String sql, String constraint) {
        var e = assertThrows(DataIntegrityViolationException.class, () -> jdbc.update(sql));
        assertTrue(e.getMessage().contains(constraint), e.getMessage());
    }

    // D4: Flyway runs V1 to V6, and Hibernate validates
    // (ddl-auto=validate stops the app from starting if the entities do not match the tables)
    @Test
    void d4_flywayAndHibernate() {
        List<String> versions = jdbc.queryForList(
            "SELECT version FROM flyway_schema_history WHERE version IS NOT NULL AND success ORDER BY installed_rank",
            String.class);

        assertEquals(List.of("1", "2", "3", "4", "5", "6"), versions);
    }
}