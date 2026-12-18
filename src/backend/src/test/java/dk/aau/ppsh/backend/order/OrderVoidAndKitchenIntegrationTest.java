package dk.aau.ppsh.backend.order;

import dk.aau.ppsh.backend.menu.MenuItem;
import dk.aau.ppsh.backend.menu.MenuItemRepository;
import dk.aau.ppsh.backend.order.OrderDtos.AddItemRequest;
import dk.aau.ppsh.backend.order.OrderDtos.CreateOrderRequest;
import dk.aau.ppsh.backend.order.OrderDtos.KitchenItemDto;
import dk.aau.ppsh.backend.order.OrderDtos.OrderDto;
import dk.aau.ppsh.backend.order.OrderDtos.OrderItemDto;
import dk.aau.ppsh.backend.tables.RestaurantTable;
import dk.aau.ppsh.backend.tables.RestaurantTableRepository;
import dk.aau.ppsh.backend.database.TestDatabase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.context.annotation.Import;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Integrationstests A15, A16, A18 og "Fund" (kapitel 12).
 *
 * Kører OrderService mod den rigtige database (Flyway + JPA), så filtrene i
 * OrderItemRepository også bliver testet. Hver test kører i en transaktion,
 * der rulles tilbage, så testdataen fra R__test_data ikke ændres.
 *
 * Forudsætter: menuen er indlæst (MenuDataLoader), tjener 2 (Mads Nielsen) er
 * aktiv, og mindst ét bord ikke har en åben ordre.
 */
@SpringBootTest
@Import(TestDatabase.class) // fresh database with R__test_data and the menu
@Transactional
class OrderVoidAndKitchenIntegrationTest {

    private static final int WAITER_ID = 2; // Mads Nielsen, WAITER, aktiv (R__test_data)
    private static final String PIZZA_DISH = "1"; // Margherita, station PIZZA, 79 kr.
    private static final String GRILL_DISH = "93"; // T-bone steak, station GRILL, 289 kr.

    @Autowired
    private OrderService service;

    @Autowired
    private MenuItemRepository menu;

    @Autowired
    private RestaurantTableRepository tables;

    // ---------- A15: voidItem på usendt ret eller to gange (409) ----------

    @Test
    @DisplayName("A15a: voidItem på en ret, der ikke er sendt, giver 409")
    void a15_voidOnUnsentItemIsRejected() {
        MenuItem pizza = dish(PIZZA_DISH);
        int orderId = newOrder().orderId();
        int orderItemId = add(orderId, pizza, 1).items().get(0).orderItemId();

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.voidItem(orderId, orderItemId));

        assertEquals(409, ex.getStatusCode().value());
        assertEquals("Retten er ikke sendt endnu", ex.getReason());
    }

    @Test
    @DisplayName("A15b: voidItem to gange på samme ret giver 409 anden gang")
    void a15_voidTwiceIsRejected() {
        MenuItem pizza = dish(PIZZA_DISH);
        int orderId = newOrder().orderId();
        int orderItemId = add(orderId, pizza, 1).items().get(0).orderItemId();
        service.send(orderId);

        OrderDto afterFirstVoid = service.voidItem(orderId, orderItemId); // første gang skal gå igennem
        assertNotNull(itemOf(afterFirstVoid, pizza).voidedAt());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.voidItem(orderId, orderItemId));

        assertEquals(409, ex.getStatusCode().value());
        assertEquals("Retten er allerede annulleret", ex.getReason());
    }

    // ---------- A16: annulleret ret tæller ikke i totalen ----------

    @Test
    @DisplayName("A16: en annulleret ret tæller ikke med i ordrens total")
    void a16_voidedItemIsNotInTotal() {
        MenuItem pizza = dish(PIZZA_DISH);
        MenuItem grill = dish(GRILL_DISH);
        int orderId = newOrder().orderId();
        add(orderId, pizza, 2);
        OrderDto withBoth = add(orderId, grill, 1);
        service.send(orderId);

        int pizzaLine = 2 * pizza.getPrice();
        int grillLine = grill.getPrice();
        assertEquals(pizzaLine + grillLine, service.get(orderId).total()); // før annullering

        int grillItemId = itemOf(withBoth, grill).orderItemId();
        OrderDto afterVoid = service.voidItem(orderId, grillItemId);

        assertEquals(pizzaLine, afterVoid.total());
        // Retten er stadig gemt til historikken, den er bare ikke fakturerbar
        assertNotNull(itemOf(afterVoid, grill).voidedAt());
        assertEquals(2, afterVoid.items().size());
    }

    // ---------- A18: kitchenQueue filtrerer på station ----------

    @Test
    @DisplayName("A18a: kitchenQueue med station returnerer kun den stations retter")
    void a18_queueIsFilteredByStation() {
        MenuItem pizza = dish(PIZZA_DISH);
        MenuItem grill = dish(GRILL_DISH);
        int orderId = newOrder().orderId();
        add(orderId, pizza, 1);
        add(orderId, grill, 1);
        service.send(orderId);

        List<KitchenItemDto> grillQueue = mine(service.kitchenQueue("GRILL"), orderId);
        assertEquals(1, grillQueue.size());
        assertEquals(grill.getName(), grillQueue.get(0).name());
        assertEquals("GRILL", grillQueue.get(0).station());

        // Stationsnavnet sammenlignes uden hensyn til store/små bogstaver
        assertEquals(1, mine(service.kitchenQueue("grill"), orderId).size());

        List<KitchenItemDto> pizzaQueue = mine(service.kitchenQueue("PIZZA"), orderId);
        assertEquals(1, pizzaQueue.size());
        assertEquals(pizza.getName(), pizzaQueue.get(0).name());
    }

    @Test
    @DisplayName("A18b: kitchenQueue uden station returnerer retter fra alle stationer")
    void a18_queueWithoutStationReturnsEverything() {
        int orderId = newOrder().orderId();
        add(orderId, dish(PIZZA_DISH), 1);
        add(orderId, dish(GRILL_DISH), 1);
        service.send(orderId);

        List<KitchenItemDto> all = mine(service.kitchenQueue(null), orderId);

        assertEquals(2, all.size());
        assertEquals(Set.of("PIZZA", "GRILL"),
                all.stream().map(KitchenItemDto::station).collect(Collectors.toSet()));
    }

    // ---------- Fund: annullering af ordre med sendte retter ----------

    /**
     * Dokumenterer et fund, ikke ønsket adfærd: når en ordre annulleres, forsvinder alle
     * dens sendte, ikke-færdige retter fra køkkenets kø, og køkkenet får ingen besked.
     * Årsag: findPendingForKitchen() udelukker annullerede ordrer, mens
     * findUnacknowledgedVoids() kun kigger på retter med voidedAt, og cancel() sætter
     * ikke voidedAt på dem. Testen skal ændres, hvis fejlen rettes (se kapitel 12.5).
     */
    @Test
    @DisplayName("Fund: annullering af ordre med sendte retter fjerner dem fra køkkenet uden besked")
    void finding_cancellingOrderWithSentItemsRemovesThemFromKitchenSilently() {
        MenuItem pizza = dish(PIZZA_DISH);
        MenuItem grill = dish(GRILL_DISH);
        int orderId = newOrder().orderId();
        add(orderId, pizza, 1);
        add(orderId, grill, 1);
        service.send(orderId);
        assertEquals(2, mine(service.kitchenQueue(null), orderId).size()); // køkkenet ser begge retter

        OrderDto cancelled = service.cancel(orderId);

        assertEquals("CANCELLED", cancelled.status());
        // 1) Retterne er væk fra køkkenskærmen ...
        assertTrue(mine(service.kitchenQueue(null), orderId).isEmpty());
        // 2) ... og der kommer ingen annulleringsbesked i stedet ...
        assertTrue(service.kitchenVoidNotices(null).stream().noneMatch(n -> n.orderId().equals(orderId)));
        // 3) ... fordi retterne hverken er markeret som annulleret eller færdige
        for (OrderItemDto item : cancelled.items()) {
            assertNotNull(item.sentAt());
            assertNull(item.voidedAt());
            assertTrue(!item.completed());
        }
    }

    // ---------- Hjælpere ----------

    private MenuItem dish(String dishNumber) {
        return menu.findFirstByDishNumberAndArchivedFalse(dishNumber)
                .orElseThrow(() -> new IllegalStateException("Retten med nummer " + dishNumber + " findes ikke i menuen"));
    }

    // Tager det første bord uden åben ordre, så testen ikke afhænger af, hvilke
    // testordrer der ligger i databasen
    private OrderDto newOrder() {
        Set<Integer> busy = service.list(true).stream()
                .map(OrderDto::tableNumber)
                .collect(Collectors.toSet());
        int free = tables.findAll().stream()
                .map(RestaurantTable::getTableNumber)
                .filter(n -> !busy.contains(n))
                .sorted()
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Alle borde har en åben ordre"));
        return service.create(new CreateOrderRequest(free, WAITER_ID));
    }

    private OrderDto add(int orderId, MenuItem dish, int quantity) {
        return service.addItem(orderId, new AddItemRequest(dish.getItemId(), quantity, null));
    }

    private static OrderItemDto itemOf(OrderDto order, MenuItem dish) {
        return order.items().stream()
                .filter(i -> i.itemId().equals(dish.getItemId()))
                .findFirst()
                .orElseThrow();
    }

    // Køen indeholder også seed-ordrerne, så vi ser kun på vores egen ordre
    private static List<KitchenItemDto> mine(List<KitchenItemDto> queue, int orderId) {
        return queue.stream().filter(i -> i.orderId().equals(orderId)).toList();
    }
}