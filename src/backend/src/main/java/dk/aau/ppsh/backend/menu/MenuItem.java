package dk.aau.ppsh.backend.menu;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Set;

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

    protected MenuItem() {}

    public MenuItem(String dishNumber, String name, Integer price, String category, String description, Boolean charcoalGrill){
        this.dishNumber = dishNumber;
        this.name = name;
        this.price = price;
        this.dishDescription = description;
        this.category = category;
        this.outOfStock = false;
        this.station = stationFor(category, charcoalGrill);

    }

    private static final Set<String> GRILL_CATEGORIES = Set.of(
    "Grill og steak specialiteter", "Burgere", "Durum", "Kebab-specialiteter", "Hjemmelavet pita", "Bagt kartoffel med fyld", "Snackkurv");


    static String stationFor(String category, Boolean charcoalGrill) {


    if (Boolean.TRUE.equals(charcoalGrill) || GRILL_CATEGORIES.contains(category)) {
        return "GRILL";
    }
        return "PIZZA";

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
}