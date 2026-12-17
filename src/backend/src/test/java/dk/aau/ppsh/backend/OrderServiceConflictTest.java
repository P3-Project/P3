// Unit tests A12-A14 luk, annuller, og afslut ret, der er i alt fem tests
// 1 A12, 2 A13 og 2 A14
package dk.aau.ppsh.backend;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import org.junit.jupiter.api.Test;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import org.springframework.web.server.ResponseStatusException;

import dk.aau.ppsh.backend.menu.MenuItem;
import dk.aau.ppsh.backend.menu.MenuItemRepository;
import dk.aau.ppsh.backend.order.OrderDtos.AddItemRequest;
import dk.aau.ppsh.backend.order.OrderItem;
import dk.aau.ppsh.backend.order.OrderItemRepository;
import dk.aau.ppsh.backend.order.OrderService;
import dk.aau.ppsh.backend.order.RestaurantOrder;
import dk.aau.ppsh.backend.order.RestaurantOrderRepository;
import dk.aau.ppsh.backend.staff.Staff;
import dk.aau.ppsh.backend.staff.StaffRepository;
import dk.aau.ppsh.backend.tables.RestaurantTable;
import dk.aau.ppsh.backend.tables.RestaurantTableRepository;

// Unit tests A12-A14: luk, annuller og afslut ret (409 Conflict)
class OrderServiceConflictTest {

    // Falske repositories, så vi ikke bruger en rigtig database
    private final RestaurantOrderRepository orders = mock(RestaurantOrderRepository.class);
    private final OrderItemRepository orderItems = mock(OrderItemRepository.class);
    private final RestaurantTableRepository tables = mock(RestaurantTableRepository.class);
    private final StaffRepository staff = mock(StaffRepository.class);
    private final MenuItemRepository menu = mock(MenuItemRepository.class);

    // Servicen vi tester
    private final OrderService service = new OrderService(orders, orderItems, tables, staff, menu);

    // Laver en åben ordre
    private RestaurantOrder lavOrdre() {
        return new RestaurantOrder(mock(RestaurantTable.class), mock(Staff.class));
    }

    // Tilføjer en ret til ordren (sendt eller ikke sendt)
    private OrderItem lavRet(RestaurantOrder order, boolean sendt) {
        OrderItem item = new OrderItem(order, mock(MenuItem.class), 1, null);
        if (sendt) {
            item.markSent();
        }
        order.getItems().add(item);
        return item;
    }

    // A12: close med usendt ret giver 409
    @Test
    void a12_closeMedUsendtRet_giver409() {
        RestaurantOrder order = lavOrdre();
        lavRet(order, false);
        when(orders.findById(1)).thenReturn(Optional.of(order));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.close(1));

        assertEquals(409, ex.getStatusCode().value());
        assertTrue(order.isOpen()); // ordren er stadig åben
    }

    // A13: ændring af lukket ordre giver 409
    @Test
    void a13_aendringAfLukketOrdre_giver409() {
        RestaurantOrder order = lavOrdre();
        order.close();
        when(orders.findById(1)).thenReturn(Optional.of(order));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.addItem(1, new AddItemRequest(5, 1, null)));

        assertEquals(409, ex.getStatusCode().value());
        assertTrue(order.getItems().isEmpty()); // der blev ikke tilføjet noget
    }

    // A13: ændring af annulleret ordre giver 409
    @Test
    void a13_aendringAfAnnulleretOrdre_giver409() {
        RestaurantOrder order = lavOrdre();
        order.cancel();
        when(orders.findById(1)).thenReturn(Optional.of(order));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.addItem(1, new AddItemRequest(5, 1, null)));

        assertEquals(409, ex.getStatusCode().value());
        assertTrue(order.getItems().isEmpty());
    }

    // Fortryd: en betalt ordre kan åbnes igen, når bordet er frit
    @Test
    void reopenAfLukketOrdre_aabnerOrdren() {
        RestaurantOrder order = lavOrdre();
        order.close();
        when(orders.findById(1)).thenReturn(Optional.of(order));
        when(orders.findByRestaurantTableTableNumberAndClosedAtIsNullAndCancelledAtIsNull(any()))
                .thenReturn(Optional.empty());

        service.reopen(1);

        assertTrue(order.isOpen());
    }

    // Fortryd: en annulleret ordre kan også åbnes igen
    @Test
    void reopenAfAnnulleretOrdre_aabnerOrdren() {
        RestaurantOrder order = lavOrdre();
        order.cancel();
        when(orders.findById(1)).thenReturn(Optional.of(order));
        when(orders.findByRestaurantTableTableNumberAndClosedAtIsNullAndCancelledAtIsNull(any()))
                .thenReturn(Optional.empty());

        service.reopen(1);

        assertTrue(order.isOpen());
    }

    // Fortryd: giver 409, hvis bordet allerede har en anden åben ordre
    @Test
    void reopenMedAndenAabenOrdrePaaBordet_giver409() {
        RestaurantOrder order = lavOrdre();
        order.close();
        when(orders.findById(1)).thenReturn(Optional.of(order));
        when(orders.findByRestaurantTableTableNumberAndClosedAtIsNullAndCancelledAtIsNull(any()))
                .thenReturn(Optional.of(lavOrdre()));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.reopen(1));

        assertEquals(409, ex.getStatusCode().value());
        assertFalse(order.isOpen()); // ordren er stadig lukket
    }

    // Fortryd: en ordre der allerede er åben giver 409
    @Test
    void reopenAfAabenOrdre_giver409() {
        RestaurantOrder order = lavOrdre();
        when(orders.findById(1)).thenReturn(Optional.of(order));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.reopen(1));

        assertEquals(409, ex.getStatusCode().value());
    }

    // A14: completeItem på ikke-sendt ret giver 409
    @Test
    void a14_completeItemPaaIkkeSendtRet_giver409() {
        RestaurantOrder order = lavOrdre();
        OrderItem ret = lavRet(order, false);
        when(orderItems.findById(10)).thenReturn(Optional.of(ret));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.completeItem(10));

        assertEquals(409, ex.getStatusCode().value());
        assertFalse(ret.isCompleted()); // retten er ikke markeret som færdig
    }

    // A14: completeItem på ret i lukket ordre giver 409
    @Test
    void a14_completeItemPaaLukketOrdre_giver409() {
        RestaurantOrder order = lavOrdre();
        OrderItem ret = lavRet(order, true);
        order.close();
        when(orderItems.findById(10)).thenReturn(Optional.of(ret));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.completeItem(10));

        assertEquals(409, ex.getStatusCode().value());
        assertFalse(ret.isCompleted());
    }
}
