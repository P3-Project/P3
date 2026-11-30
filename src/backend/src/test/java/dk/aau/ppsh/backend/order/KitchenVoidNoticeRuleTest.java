package dk.aau.ppsh.backend.order;

import dk.aau.ppsh.backend.menu.MenuItem;
import dk.aau.ppsh.backend.menu.MenuItemRepository;
import dk.aau.ppsh.backend.order.OrderDtos.KitchenVoidDto;
import dk.aau.ppsh.backend.staff.StaffRepository;
import dk.aau.ppsh.backend.tables.RestaurantTable;
import dk.aau.ppsh.backend.tables.RestaurantTableRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Enhedstest A17 (kapitel 12.3): 3-minutters-reglen for køkkenbeskeden.
 *
 * Ingen Spring og ingen database. Repositories er mocks, så testen kun
 * afprøver reglen i OrderService.kitchenVoidNotices().
 */
class KitchenVoidNoticeRuleTest {

    private static final Instant SENT_AT = Instant.parse("2026-11-29T12:00:00Z");

    private final OrderItemRepository orderItems = mock(OrderItemRepository.class);
    private final OrderService service = new OrderService(
            mock(RestaurantOrderRepository.class),
            orderItems,
            mock(RestaurantTableRepository.class),
            mock(StaffRepository.class),
            mock(MenuItemRepository.class));

    @Test
    @DisplayName("A17: køkkenet får kun besked, når retten har været sendt i mindst 3 minutter")
    void a17_noticeOnlyWhenDishWasInKitchenForThreeMinutesOrMore() {
        // Mock-objekterne bygges FØR when(...), ellers får Mockito en "unfinished stubbing"
        List<OrderItem> voided = List.of(
                voidedItem(1, Duration.ofSeconds(30)),   // fjernet hurtigt: ingen besked
                voidedItem(2, Duration.ofSeconds(179)),  // lige under grænsen: ingen besked
                voidedItem(3, Duration.ofMinutes(3)),    // præcis på grænsen: besked
                voidedItem(4, Duration.ofMinutes(10)));  // længe i køkkenet: besked
        when(orderItems.findUnacknowledgedVoids()).thenReturn(voided);

        List<Integer> notified = service.kitchenVoidNotices(null).stream()
                .map(KitchenVoidDto::orderItemId)
                .toList();

        assertEquals(List.of(3, 4), notified);
    }

    // En annulleret ret, der blev sendt kl. 12:00 og annulleret efter "inKitchen"
    private static OrderItem voidedItem(int orderItemId, Duration inKitchen) {
        RestaurantTable table = mock(RestaurantTable.class);
        when(table.getTableNumber()).thenReturn(4);

        RestaurantOrder order = mock(RestaurantOrder.class);
        when(order.getOrderId()).thenReturn(1);
        when(order.getRestaurantTable()).thenReturn(table);

        MenuItem dish = mock(MenuItem.class);
        when(dish.getName()).thenReturn("T-BONE STEAK");
        when(dish.getStation()).thenReturn("GRILL");

        OrderItem item = mock(OrderItem.class);
        when(item.getOrderItemId()).thenReturn(orderItemId);
        when(item.getRestaurantOrder()).thenReturn(order);
        when(item.getMenuItem()).thenReturn(dish);
        when(item.getQuantity()).thenReturn(1);
        when(item.getSentAt()).thenReturn(SENT_AT);
        when(item.getVoidedAt()).thenReturn(SENT_AT.plus(inKitchen));
        return item;
    }
}