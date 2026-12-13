package dk.aau.ppsh.backend.tables;

import jakarta.persistence.*;


// Maps to the 'resturant_table' table created in V1
@Entity
@Table(name="restaurant_table") // class name != table name, so we say it explicitly
public class RestaurantTable{
    @Id // NO @GeneratedValue: the restaurant picks the numbers
    @Column(name="table_number") // Java uses camelCase, SQL uses snake_case
    private Integer tableNumber;
    private Integer seats; // column name is the same, so no @Column needed

    // Where the table stands. 'area' keeps the rooms apart; posX and posY are
    // grid squares on that room's floor plan, used by the reservation screen.
    private String area;
    @Column(name="pos_x") private Integer posX;
    @Column(name="pos_y") private Integer posY;

    public Integer getTableNumber() {return tableNumber;}
    public Integer getSeats() {return seats;}
    public String getArea() {return area;}
    public Integer getPosX() {return posX;}
    public Integer getPosY() {return posY;}
}