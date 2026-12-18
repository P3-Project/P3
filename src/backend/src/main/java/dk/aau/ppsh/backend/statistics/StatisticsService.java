package dk.aau.ppsh.backend.statistics;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Statistics for the manager (C.4): orders, revenue, the busiest days and hours, and the most
 * ordered dishes in a period. Only reads, so it uses plain SQL (JdbcClient) instead of entities:
 * the database does the counting and adding up, and only the results are sent to Java.
 *
 * Rules for what counts:
 *  - cancelled orders are left out completely
 *  - revenue only counts CLOSED (paid) orders, at the price the dish had when it was ordered
 *  - cancelled dishes (voided) and dishes never sent to the kitchen are not counted
 *  - days and hours are Danish time, so an order at 00:30 belongs to the right evening
 */
@Service
public class StatisticsService {

    private static final int MAX_DAYS = 366;
    private static final int FIRST_HOUR = 11; // opening time, hours outside 11-22 are still shown if used
    private static final int LAST_HOUR = 22;

    // The parts of the WHERE that every query shares
    private static final String IN_PERIOD = """
            (o.created_at AT TIME ZONE 'Europe/Copenhagen')::date BETWEEN CAST(:from AS date) AND CAST(:to AS date)
            AND o.cancelled_at IS NULL
            """;
    private static final String COUNTED_DISH = """
            oi.voided_at IS NULL AND oi.sent_at IS NOT NULL
            """;

    private final JdbcClient jdbc;

    public StatisticsService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    // --- What is sent to the browser ---

    public record Day(LocalDate date, long orders, long revenue) {}
    public record Hour(int hour, long orders) {}
    public record Dish(String name, String dishNumber, long quantity, long revenue) {}

    public record Statistics(
            LocalDate from, LocalDate to,
            long orders,          // orders that were not cancelled
            long closedOrders,    // of those, paid and closed
            long revenue,         // kr., closed orders only
            long dishes,          // dishes sent to the kitchen and not cancelled
            long averagePerOrder, // revenue / closed orders, kr.
            List<Day> perDay,     // every day in the period, also days with 0
            List<Hour> perHour,   // orders per hour of the day
            List<Dish> topDishes) {}

    public Statistics forPeriod(LocalDate from, LocalDate to) {
        if (to.isBefore(from)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Slutdatoen er før startdatoen");
        }
        if (ChronoUnit.DAYS.between(from, to) >= MAX_DAYS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vælg højst et år ad gangen");
        }

        long[] orderCounts = jdbc.sql("""
                SELECT COUNT(*) AS orders,
                       COUNT(*) FILTER (WHERE o.closed_at IS NOT NULL) AS closed
                FROM customer_order o
                WHERE """ + IN_PERIOD)
                .param("from", from).param("to", to)
                .query((rs, n) -> new long[] { rs.getLong("orders"), rs.getLong("closed") })
                .single();

        long[] dishTotals = jdbc.sql("""
                SELECT COALESCE(SUM(oi.unit_price * oi.quantity) FILTER (WHERE o.closed_at IS NOT NULL), 0) AS revenue,
                       COALESCE(SUM(oi.quantity), 0) AS dishes
                FROM order_item oi
                JOIN customer_order o ON o.order_id = oi.order_id
                WHERE """ + IN_PERIOD + " AND " + COUNTED_DISH)
                .param("from", from).param("to", to)
                .query((rs, n) -> new long[] { rs.getLong("revenue"), rs.getLong("dishes") })
                .single();

        long revenue = dishTotals[0];
        long closed = orderCounts[1];

        return new Statistics(from, to, orderCounts[0], closed, revenue, dishTotals[1],
                closed == 0 ? 0 : Math.round((double) revenue / closed),
                perDay(from, to), perHour(from, to), topDishes(from, to));
    }

    // --- The parts ---

    private List<Day> perDay(LocalDate from, LocalDate to) {
        Map<LocalDate, Long> orders = new TreeMap<>();
        jdbc.sql("""
                SELECT (o.created_at AT TIME ZONE 'Europe/Copenhagen')::date AS day, COUNT(*) AS orders
                FROM customer_order o
                WHERE """ + IN_PERIOD + " GROUP BY day")
                .param("from", from).param("to", to)
                .query((rs, n) -> orders.put(rs.getObject("day", LocalDate.class), rs.getLong("orders")))
                .list();

        Map<LocalDate, Long> revenue = new TreeMap<>();
        jdbc.sql("""
                SELECT (o.created_at AT TIME ZONE 'Europe/Copenhagen')::date AS day,
                       SUM(oi.unit_price * oi.quantity) AS revenue
                FROM order_item oi
                JOIN customer_order o ON o.order_id = oi.order_id
                WHERE """ + IN_PERIOD + " AND " + COUNTED_DISH + " AND o.closed_at IS NOT NULL GROUP BY day")
                .param("from", from).param("to", to)
                .query((rs, n) -> revenue.put(rs.getObject("day", LocalDate.class), rs.getLong("revenue")))
                .list();

        // One row for EVERY day, so the chart shows quiet days as 0 instead of skipping them
        List<Day> days = new ArrayList<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            days.add(new Day(d, orders.getOrDefault(d, 0L), revenue.getOrDefault(d, 0L)));
        }
        return days;
    }

    private List<Hour> perHour(LocalDate from, LocalDate to) {
        Map<Integer, Long> counts = new TreeMap<>();
        jdbc.sql("""
                SELECT EXTRACT(HOUR FROM o.created_at AT TIME ZONE 'Europe/Copenhagen')::int AS hour, COUNT(*) AS orders
                FROM customer_order o
                WHERE """ + IN_PERIOD + " GROUP BY hour")
                .param("from", from).param("to", to)
                .query((rs, n) -> counts.put(rs.getInt("hour"), rs.getLong("orders")))
                .list();

        // Opening hours always shown (also with 0), plus any hour outside them that had orders
        for (int h = FIRST_HOUR; h <= LAST_HOUR; h++) counts.putIfAbsent(h, 0L);
        return counts.entrySet().stream().map(e -> new Hour(e.getKey(), e.getValue())).toList();
    }

    private List<Dish> topDishes(LocalDate from, LocalDate to) {
        return jdbc.sql("""
                SELECT m.name, m.dish_number, SUM(oi.quantity) AS quantity,
                       COALESCE(SUM(oi.unit_price * oi.quantity) FILTER (WHERE o.closed_at IS NOT NULL), 0) AS revenue
                FROM order_item oi
                JOIN customer_order o ON o.order_id = oi.order_id
                JOIN menu_item m ON m.item_id = oi.item_id
                WHERE """ + IN_PERIOD + " AND " + COUNTED_DISH + """
                 GROUP BY m.item_id, m.name, m.dish_number
                 ORDER BY quantity DESC, m.name
                 LIMIT 10
                """)
                .param("from", from).param("to", to)
                .query((rs, n) -> new Dish(rs.getString("name"), rs.getString("dish_number"),
                        rs.getLong("quantity"), rs.getLong("revenue")))
                .list();
    }
}
