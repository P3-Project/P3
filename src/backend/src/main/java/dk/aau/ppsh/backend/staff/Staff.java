package dk.aau.ppsh.backend.staff;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;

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

    // BCrypt hash of the manager's password. NULL for waiters and kitchen staff.
    // @JsonIgnore: never sent to the browser, not even as a hash.
    @JsonIgnore
    @Column(name = "password_hash")
    private String passwordHash;

    protected Staff() {} // for JPA

    // A new staff member. The id and staff number are chosen by StaffService.
    public Staff(Integer staffId, String staffNumber, String name, String role) {
        this.staffId = staffId;
        this.staffNumber = staffNumber;
        this.name = name;
        this.role = role;
        this.active = true;
    }

    public Integer getStaffId() { return staffId; }
    public String getStaffNumber() { return staffNumber; }
    public String getName() { return name; }
    public String getRole() { return role; }
    public Boolean getActive() { return active; }

    @JsonIgnore
    public String getPasswordHash() { return passwordHash; }

    // Sent to the browser instead of the hash, so the staff page can show "Adgangskode: sat / mangler"
    public boolean getHasPassword() { return passwordHash != null; }

    public void setName(String name) { this.name = name; }
    public void setRole(String role) { this.role = role; }
    public void setActive(Boolean active) { this.active = active; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
}
