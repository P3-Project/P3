package dk.aau.ppsh.backend.tables;

import java.math.BigDecimal;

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
    // Decimal, because tables are placed freely on the plan rather than on
    // whole grid squares. BigDecimal to match NUMERIC in the database, so
    // ddl-auto=validate is happy.
    @Column(name="pos_x") private BigDecimal posX;
    @Column(name="pos_y") private BigDecimal posY;

    public Integer getTableNumber() {return tableNumber;}
    public Integer getSeats() {return seats;}
    public String getArea() {return area;}
    public BigDecimal getPosX() {return posX;}
    public BigDecimal getPosY() {return posY;}
}