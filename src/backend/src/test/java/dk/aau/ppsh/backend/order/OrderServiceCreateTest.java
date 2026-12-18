package dk.aau.ppsh.backend.order;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import static org.mockito.ArgumentMatchers.any;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.web.server.ResponseStatusException;

import dk.aau.ppsh.backend.menu.MenuItemRepository;
import dk.aau.ppsh.backend.order.OrderDtos.CreateOrderRequest;
import dk.aau.ppsh.backend.order.OrderDtos.OrderDto;
import dk.aau.ppsh.backend.staff.StaffRepository;
import dk.aau.ppsh.backend.tables.RestaurantTableRepository;

@ExtendWith(MockitoExtension.class)
// LENIENT: not every test reaches every stub in setUp (ex: an unknown table stops before the staff check)
@MockitoSettings(strictness = Strictness.LENIENT)
class OrderServiceCreateTest {
    
    // The five repositories are replaced by mocks, so no database is needed
    @Mock RestaurantOrderRepository orders;
    @Mock OrderItemRepository orderItems;
    @Mock RestaurantTableRepository tables;
    @Mock StaffRepository staff;
    @Mock MenuItemRepository menu;

    @InjectMocks OrderService service; // Mockito passes the mocks to the constructor

    @BeforeEach
    void setUp(){
        // Test world: table 3 exists, waiter 2 is active, table 3 has no open order
        when(tables.findById(3)).thenReturn(Optional.of(TestData.table(3)));
        when(staff.findById(2)).thenReturn(Optional.of(TestData.waiter(2)));
        when(orders.findByRestaurantTableTableNumberAndClosedAtIsNullAndCancelledAtIsNull(3)).thenReturn(Optional.empty());

        // Save() returns the same order with an id, like the database would
        when(orders.save(any(RestaurantOrder.class))).thenAnswer(inv -> {
            RestaurantOrder o = inv.getArgument(0);
            TestData.set(o, TestData.ORDER_ID, 1);
            return o;
        });
    }

    private OrderDto create(int table, int staffId){
        return service.create(new CreateOrderRequest(table, staffId));
    }

    // --- A1 ---
    @Test @DisplayName("A1: an order is created on a free table")
    void createsOrderOnFreeTable() {
        OrderDto dto = create(3, 2);

        assertEquals("OPEN", dto.status());
        assertEquals(3, dto.tableNumber());
        assertEquals(2, dto.waiterId());
        verify(orders).save(any(RestaurantOrder.class));
    }

    // --- A2 ---
    @Test @DisplayName("A2: a table with an open order gives 409")
    void tableWithOpenOrderGives409() {
        // Arrage: table 3 already has an open order
        RestaurantOrder existing = TestData.openOrder(9, TestData.table(3), TestData.waiter(2));
        when(orders.findByRestaurantTableTableNumberAndClosedAtIsNullAndCancelledAtIsNull(3)).thenReturn(Optional.of(existing));

        // Act
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> create(3, 2));

        // Assert: 409, the Danish Message, and nothing saved
        assertEquals(409, ex.getStatusCode().value());
        assertEquals("Bord 3 har allerede en åben ordre", ex.getReason());
        verify(orders, never()).save(any());
    }

    // --- A3 ---
    @Test @DisplayName("A3-a: KITCHEN staff cannot create an order (409)")
    void kitchenCannotCreate() {
        when(staff.findById(5)).thenReturn(Optional.of(TestData.kitchen(5)));
        expectStatus(409, 3, 5);
    }

    @Test @DisplayName("A3-b: an inactive waiter cannot create an order (409)")
    void inactiveWaiterCannotCreate(){
        when(staff.findById(6)).thenReturn(Optional.of(TestData.staff(6, "WAITER", false)));
        expectStatus(409, 3, 6);
    }

    // --- A4 ---
    @Test @DisplayName("A4-a: an unknown table gives 404")
    void unknownTableGives404(){
        when(staff.findById(99)).thenReturn(Optional.empty());
        expectStatus(404, 99, 3);
    }

    @Test @DisplayName("A4-b: an unknown staff member gives 404")
    void unknownStaffGives404() {
        when(staff.findById(99)).thenReturn(Optional.empty());
        expectStatus(404, 3, 99);
    }

    /** Helper: create(...) must fail with given HTTP status and save nothing */
    private void expectStatus(int status, int table, int staffId){
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> create(table, staffId));
        assertEquals(status, ex.getStatusCode().value());
        verify(orders, never()).save(any());
    }
}