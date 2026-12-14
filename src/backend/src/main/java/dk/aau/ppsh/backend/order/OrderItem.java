package dk.aau.ppsh.backend.order;
import dk.aau.ppsh.backend.menu.MenuItem;
import jakarta.persistence.*;
import java.time.Instant;


@Entity
@Table(name = "order_item")
public class OrderItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "order_item_id")
    private Integer orderItemId;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id")
    private RestaurantOrder restaurantOrder;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "item_id")
    private MenuItem menuItem;

    private Integer quantity;
    private String note;

    // The price when the dish was ordered. The manager can change the menu price later,
    // and that must not change old bills or the statistics.
    @Column(name = "unit_price")
    private Integer unitPrice;

    @Column(name = "sent_at")
    private Instant sentAt;

    private boolean completed;

    @Column(name = "voided_at")
    private Instant voidedAt;

    @Column(name = "void_acknowledged")
    private boolean voidAcknowledged;

    protected OrderItem() {}

    public OrderItem(RestaurantOrder restaurantOrder, MenuItem menuItem, Integer quantity, String note) {
        this.restaurantOrder = restaurantOrder;
        this.menuItem = menuItem;
        this.unitPrice = menuItem.getPrice(); // copied now, so a later price change doesn't affect it
        this.quantity = quantity;
        this.note = note;
    }

    public Integer getUnitPrice() { return unitPrice; }

    public boolean isSent() { return sentAt != null; }

    public Integer getOrderItemId() { return orderItemId; }
    public RestaurantOrder getRestaurantOrder() { return restaurantOrder; }
    public MenuItem getMenuItem() { return menuItem; }
    public Integer getQuantity() { return quantity; }
    public String getNote() { return note; }
    public Instant getSentAt() { return sentAt; }
    public boolean isCompleted() { return completed; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
    public void setNote(String note) { this.note = note; }
    public void markSent() { this.sentAt = Instant.now(); }
    public void markCompleted() { this.completed = true; }
    public Instant getVoidedAt() { return voidedAt; }
    public boolean isVoided() { return voidedAt != null; }
    public boolean isVoidAcknowledged() { return voidAcknowledged; }
    public void markVoided() { this.voidedAt = Instant.now(); }
    public void acknowledgeVoid() { this.voidAcknowledged = true; }
}