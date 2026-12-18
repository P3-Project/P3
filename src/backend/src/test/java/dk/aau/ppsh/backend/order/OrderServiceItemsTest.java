package dk.aau.ppsh.backend.order;

import dk.aau.ppsh.backend.menu.MenuItem;
import dk.aau.ppsh.backend.menu.MenuItemRepository;
import dk.aau.ppsh.backend.order.OrderDtos.AddItemRequest;
import dk.aau.ppsh.backend.order.OrderDtos.UpdateItemRequest;
import dk.aau.ppsh.backend.staff.StaffRepository;
import dk.aau.ppsh.backend.tables.RestaurantTableRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/**
 * The rules OrderService applies to the dishes on an existing order (A5-A11):
 * adding, merging, changing and sending. Every rule here works on the order's
 * own list of items, so the five repositories are replaced by mocks and no
 * database is involved.
 */
@ExtendWith(MockitoExtension.class)
// LENIENT: not every test reaches every stub in setUp (the sending tests never touch the menu)
@MockitoSettings(strictness = Strictness.LENIENT)
class OrderServiceItemsTest {

    @Mock RestaurantOrderRepository orders;
    @Mock OrderItemRepository orderItems;
    @Mock RestaurantTableRepository tables;
    @Mock StaffRepository staff;
    @Mock MenuItemRepository menu;

    @InjectMocks OrderService service;

    private static final int ORDER_ID = 1;

    private RestaurantOrder order;
    private MenuItem margherita;

    @BeforeEach
    void setUp() {
        // Test world: order 1 is open on table 4, and dish 10 is on the menu
        order = TestData.openOrder(ORDER_ID, TestData.table(4), TestData.waiter(2));
        margherita = TestData.dish(10, "10", "Margherita", 95, "PIZZA");

        when(orders.findById(ORDER_ID)).thenReturn(Optional.of(order));
        when(menu.findById(10)).thenReturn(Optional.of(margherita));
    }

    private void addDish(int itemId, int quantity, String note) {
        service.addItem(ORDER_ID, new AddItemRequest(itemId, quantity, note));
    }

    // --- A5 ---
    @Test @DisplayName("A5: a sold-out dish is rejected with 409 and nothing is added")
    void soldOutDishGives409() {
        // Arrange: dish 11 is on the menu but sold out
        MenuItem soldOut = TestData.soldOut(TestData.dish(11, "11", "Moro", 120, "GRILL"));
        when(menu.findById(11)).thenReturn(Optional.of(soldOut));

        // Act
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> addDish(11, 1, null));

        // Assert: 409, the Danish message shown to the waiter, and an untouched order
        assertEquals(409, ex.getStatusCode().value());
        assertEquals("Moro er udsolgt", ex.getReason());
        assertTrue(order.getItems().isEmpty());
    }

    // --- A6 ---
    @Test @DisplayName("A6: the same dish with the same note raises the quantity")
    void sameDishAndNoteIsMerged() {
        // Arrange
        addDish(10, 2, "uden løg");

        // Act
        addDish(10, 1, "uden løg");

        // Assert: one line of three, not two lines
        assertEquals(1, order.getItems().size());
        assertEquals(3, order.getItems().get(0).getQuantity());
    }

    @Test @DisplayName("A6: a blank note counts as no note, so the lines are still merged")
    void blankNoteCountsAsNoNote() {
        // Arrange
        addDish(10, 1, null);

        // Act
        addDish(10, 1, "   ");

        // Assert
        assertEquals(1, order.getItems().size());
        assertEquals(2, order.getItems().get(0).getQuantity());
        assertNull(order.getItems().get(0).getNote());
    }

    // --- A7 ---
    @Test @DisplayName("A7: the same dish with a different note becomes a second line")
    void differentNoteGivesTwoLines() {
        // Arrange
        addDish(10, 1, "uden løg");

        // Act
        addDish(10, 1, "ekstra ost");

        // Assert
        assertEquals(2, order.getItems().size());
        assertEquals("uden løg", order.getItems().get(0).getNote());
        assertEquals("ekstra ost", order.getItems().get(1).getNote());
    }

    @Test @DisplayName("A7: a dish already sent is not merged into")
    void sentDishIsNotMergedInto() {
        // Arrange: the same dish is already in the kitchen
        OrderItem inKitchen = TestData.sent(
                TestData.line(1, order, margherita, 1, null), TestData.NOW);

        // Act
        addDish(10, 1, null);

        // Assert: a new line, and the one in the kitchen is unchanged
        assertEquals(2, order.getItems().size());
        assertEquals(1, inKitchen.getQuantity());
    }

    // --- A8 ---
    @Test @DisplayName("A8: changing a dish that has been sent gives 409")
    void sentDishCannotBeChanged() {
        // Arrange
        OrderItem sent = TestData.sent(
                TestData.line(1, order, margherita, 1, null), TestData.NOW);

        // Act
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.updateItem(ORDER_ID, 1, new UpdateItemRequest(5, "mere")));

        // Assert: rejected, and the quantity is untouched
        assertEquals(409, ex.getStatusCode().value());
        assertEquals("Retten er allerede sendt til køkkenet", ex.getReason());
        assertEquals(1, sent.getQuantity());
    }

    @Test @DisplayName("A8: removing a dish that has been sent gives 409")
    void sentDishCannotBeRemoved() {
        // Arrange
        TestData.sent(TestData.line(1, order, margherita, 1, null), TestData.NOW);

        // Act
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.removeItem(ORDER_ID, 1));

        // Assert: rejected, and the dish is still on the order
        assertEquals(409, ex.getStatusCode().value());
        assertEquals(1, order.getItems().size());
    }

    // --- A9 ---
    @Test @DisplayName("A9: send marks every unsent dish on the order")
    void sendMarksEveryUnsentDish() {
        // Arrange
        TestData.line(1, order, margherita, 1, null);
        TestData.line(2, order, TestData.steak(12), 2, "medium rare");

        // Act
        service.send(ORDER_ID);

        // Assert
        assertTrue(order.getItems().stream().allMatch(OrderItem::isSent));
    }

    // --- A10 ---
    @Test @DisplayName("A10: sending again only sends the new dish and leaves the first one alone")
    void secondSendOnlySendsTheNewDish() {
        // Arrange: a starter is already in the kitchen, a main course has just been added
        OrderItem starter = TestData.sent(
                TestData.line(1, order, margherita, 1, null), TestData.NOW);
        Instant firstSentAt = starter.getSentAt();
        OrderItem mainCourse = TestData.line(2, order, TestData.steak(12), 1, null);

        // Act
        service.send(ORDER_ID);

        // Assert: the starter keeps its original time, so the kitchen does not see it as new
        assertEquals(firstSentAt, starter.getSentAt());
        assertTrue(mainCourse.isSent());
    }

    // --- A11 ---
    @Test @DisplayName("A11: sending when everything is already sent gives 409")
    void sendWithNothingNewGives409() {
        // Arrange
        TestData.sent(TestData.line(1, order, margherita, 1, null), TestData.NOW);

        // Act
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.send(ORDER_ID));

        // Assert
        assertEquals(409, ex.getStatusCode().value());
        assertEquals("Der er intet nyt at sende til køkkenet", ex.getReason());
    }

    @Test @DisplayName("A11: sending an order with no dishes at all gives 409")
    void sendOnEmptyOrderGives409() {
        // Act
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.send(ORDER_ID));

        // Assert
        assertEquals(409, ex.getStatusCode().value());
        assertEquals("Der er intet nyt at sende til køkkenet", ex.getReason());
    }
}
