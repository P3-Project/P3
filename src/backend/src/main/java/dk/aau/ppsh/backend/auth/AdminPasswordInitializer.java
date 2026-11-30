package dk.aau.ppsh.backend.auth;

import dk.aau.ppsh.backend.staff.Staff;
import dk.aau.ppsh.backend.staff.StaffRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

// At startup: gives every MANAGER without a password the one from PPSH_ADMIN_PASSWORD.
// The password is never written in the code or in Git, only its BCrypt hash ends up in the database.
@Component
@Order(0) // before MenuDataLoader (1) and TestOrderSeeder (2)
public class AdminPasswordInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminPasswordInitializer.class);

    private final StaffRepository staff;
    private final PasswordEncoder passwords;
    private final String initialPassword;

    public AdminPasswordInitializer(StaffRepository staff, PasswordEncoder passwords,
                                    @Value("${ppsh.admin.password:}") String initialPassword) {
        this.staff = staff;
        this.passwords = passwords;
        this.initialPassword = initialPassword;
    }

    @Override
    public void run(String... args) {
        var managers = staff.findByRoleAndPasswordHashIsNull("MANAGER");
        if (managers.isEmpty()) return; // everyone already has a password

        if (initialPassword.isBlank()) {
            log.warn("No admin password set. Start the backend with PPSH_ADMIN_PASSWORD=... to let the owner log in.");
            return;
        }
        for (Staff manager : managers) {
            manager.setPasswordHash(passwords.encode(initialPassword));
            staff.save(manager);
            log.info("Admin password set for {}", manager.getStaffNumber());
        }
    }
}