package dk.aau.ppsh.backend.staff; 

import org.springframework.data.jpa.repository.JpaRepository;  

import java.util.List;
import java.util.Optional;

public interface StaffRepository extends JpaRepository<Staff, Integer>{ 

    // Login: "s002" and "S002" are the same staff member
    Optional<Staff> findByStaffNumberIgnoreCase(String staffNumber);

    // Startup: owners who don't have a password yet
    List<Staff> findByRoleAndPasswordHashIsNull(String role);
}