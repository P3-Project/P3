package dk.aau.ppsh.backend.order;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static dk.aau.ppsh.backend.order.TestData.NOW;
import static org.junit.jupiter.api.Assertions.*;

class OrderItemTest {

    private OrderItem item;

    @BeforeEach
    void setUp() {
        RestaurantOrder order = TestData.openOrder(1, TestData.table(3), TestData.waiter(2));
        item = TestData.line(10, order, TestData.pizza(7), 1, null); // Unsent, not voided
    }

    @Test @DisplayName("B3-a: New lines are neither sent nor voided")
    void newLineIsNotSentOrVoided(){
        assertFalse(item.isSent());
        assertFalse(item.isVoided());
    }

    @Test @DisplayName("B3-b: SentAt gives isSent() = true")
    void sentAtMeansSent(){
        TestData.sent(item, NOW);
        assertTrue(item.isSent());
        assertFalse(item.isVoided());
    }

    @Test @DisplayName("B3-c: voidedAt gives isVoided() = true")
    void voidedAtMeansVoided() {
        TestData.sent(item, NOW);
        TestData.voided(item, NOW.plusMinutes(4));
        assertTrue(item.isVoided());
        assertTrue(item.isSent()); // A voided dish was still sent
    }
}
