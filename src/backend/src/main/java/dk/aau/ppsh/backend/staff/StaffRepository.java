package dk.aau.ppsh.backend.staff;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface StaffRepository extends JpaRepository<Staff, Integer> {

    // Login: "s001" and "S001" are the same number
    Optional<Staff> findByStaffNumberIgnoreCase(String staffNumber);

    // At startup: managers who still have no password
    List<Staff> findByRoleAndPasswordHashIsNull(String role);

    // The staff page: sorted by number (S001, S002, ...)
    List<Staff> findAllByOrderByStaffNumberAsc();
}
