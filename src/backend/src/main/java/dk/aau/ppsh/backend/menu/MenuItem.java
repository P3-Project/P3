package dk.aau.ppsh.backend.menu;

import jakarta.persistence.*;

@Entity
@Table(name = "menu_item")

public class MenuItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "item_id")
    private Integer itemId;
    @Column(name = "dish_number")
    private String dishNumber;
    private String name;
    private Integer price;
    @Column(name = "dish_description")
    private String dishDescription;
    private String station;
    @Column(name = "out_of_stock")
    private Boolean outOfStock;
    private String category;
    @Column(name = "prep_time")
    private Integer prepTime;
    // Removed by the manager: hidden from the menu, but kept because old orders point to it
    private Boolean archived = false;

    protected MenuItem() {}

    public MenuItem(String dishNumber, String name, Integer price, String category, String description, Boolean charcoalGrill){
        this.dishNumber = dishNumber;
        this.name = name;
        this.price = price;
        this.dishDescription = description;
        this.category = category;
        this.outOfStock = false;
        this.station = Boolean.TRUE.equals(charcoalGrill) ? "GRILL" : "PIZZA";
    }

    // A dish added by the manager on the menu page (C.3). The station is chosen directly,
    // instead of being guessed from the scraped "charcoalGrill" flag.
    // Used when a dish is created with a chosen kitchen (manager page + menu.json "station")
    public static MenuItem added(String dishNumber, String name, Integer price, String category,
                                 String description, String station) {
        MenuItem m = new MenuItem(dishNumber, name, price, category, description, false);
        m.station = station;
        return m;
    }

    // The manager edits a dish. Old orders are not affected: they keep the price they had
    // when they were ordered (order_item.unit_price).
    public void update(String dishNumber, String name, Integer price, String category,
                       String description, String station) {
        this.dishNumber = dishNumber;
        this.name = name;
        this.price = price;
        this.category = category;
        this.dishDescription = description;
        this.station = station;
    }

    public void setOutOfStock(boolean outOfStock) {
        this.outOfStock = outOfStock;
    }

    public void archive() {
        this.archived = true;
    }

    public Integer getItemId() {
        return itemId;
    }

    public String getDishNumber() {
        return dishNumber;
    }

    public String getName() {
        return name;
    }

    public Integer getPrice() {
        return price;
    }

    public String getDishDescription() {
        return dishDescription;
    }

    public String getStation() {
        return station;
    }

    public Boolean getOutOfStock() {
        return outOfStock;
    }

    public String getCategory() {
        return category;
    }

    public Integer getPrepTime() {
        return prepTime;
    }

    public Boolean getArchived() {
        return archived;
    }
}
