package dk.aau.ppsh.backend.auth;

import com.fasterxml.jackson.annotation.JsonIgnore;
import dk.aau.ppsh.backend.staff.Staff;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.io.Serializable;
import java.util.List;

// The logged-in staff member. Stored in the session and sent to the frontend by /api/auth/me.
// Serializable, because Tomcat may save sessions to disk.
public record StaffPrincipal(Integer staffId, String staffNumber, String name, String role) implements Serializable {

    public static StaffPrincipal of(Staff staff) {
        return new StaffPrincipal(staff.getStaffId(), staff.getStaffNumber(), staff.getName(), staff.getRole());
    }

    // Spring Security checks roles as "ROLE_WAITER", "ROLE_KITCHEN" and "ROLE_MANAGER"
    @JsonIgnore
    public List<GrantedAuthority> authorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role));
    }
}