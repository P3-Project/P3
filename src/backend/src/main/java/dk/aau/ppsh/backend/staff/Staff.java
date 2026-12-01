package dk.aau.ppsh.backend.staff;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "staff")
public class Staff {

    @Id
    @Column(name = "staff_id")
    private Integer staffId;

    @Column(name = "staff_number")
    private String staffNumber;

    private String name;

    private String role;

    private Boolean active;

    public Integer getStaffId() { return staffId; }
    public String getStaffNumber() { return staffNumber; }
    public String getName() { return name; }
    public String getRole() { return role; }
    public Boolean getActive() { return active; }

    public void setRole(String role) { this.role = role; }

    // BCrypt hash of the owner's password (NULL for everyone else).
    //  @JsonIgnore: never sent out by GET /api/staff
    @JsonIgnore
    @Column(name = "password_hash")
    private String passwordHash;

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
} 