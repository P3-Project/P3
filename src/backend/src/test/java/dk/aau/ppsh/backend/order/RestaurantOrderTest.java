package dk.aau.ppsh.backend.order;

import org.junit.jupiter.api.Test;

import dk.aau.ppsh.backend.order.RestaurantOrder;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;

import static dk.aau.ppsh.backend.order.TestData.NOW;
import static org.junit.jupiter.api.Assertions.*;


class RestaurantOrderTest {
    private RestaurantOrder order;

    @BeforeEach
    void setUp() {
        // Arrange: a fresh open order on table 3, waiter 2
        order = TestData.openOrder(1, TestData.table(3), TestData.waiter(2));
    }

    // String.valueOf works whether getStatus() return an enum or a string
    private String status() { return String.valueOf(order.getStatus()); }

    // --- B1: status is derived from the timestamps ---

    @Test @DisplayName("B1-a: new order without timestamps is OPEN")
    void newOrderIsOpen() {
        assertEquals("OPEN", status());
    }

    @Test @DisplayName("B1-b: closedAt gives CLOSED")
    void closedOrderGivesClosed() {
        TestData.set(order, "closedAt", NOW.plusHours(1));
        assertEquals("CLOSED", status());
    }

    @Test @DisplayName("B1-c: cancelledAt gives CANCELLED")
    void cancelledOrderGivesCancelled() {
        TestData.set(order, "cancelledAt", NOW.plusMinutes(5));
        assertEquals("CANCELLED", status());
    }

    @Test @DisplayName("B1-d: CANCELLED takes precedence over CLOSED & CANCELLED")
    void cancelledPrecedesClosed() {
        TestData.set(order, "closedAt", NOW.plusHours(1));
        TestData.set(order, "cancelledAt", NOW.plusMinutes(5));
        assertEquals("CANCELLED", status());
    }

    // --- B2: isOpen() after close() and cencel() ---

    @Test @DisplayName("B2-a; isOpen() returns false after close()")
    void notOpenAfterClose() {
        assertTrue(order.isOpen());  // precondition
        order.close();               // Act
        assertFalse(order.isOpen()); // Assert
        assertEquals("CLOSED", status());
    }

    @Test @DisplayName("B2-b: isOpen() return false after cancel()")
    void notOpenAfterCancel() {
        assertTrue(order.isOpen());   // precondition
        order.cancel();               // Act
        assertFalse(order.isOpen());  // Assert
        assertEquals("CANCELLED", status());
    }
}
