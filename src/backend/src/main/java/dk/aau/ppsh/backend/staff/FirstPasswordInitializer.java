package dk.aau.ppsh.backend.staff;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

// At startup: every MANAGER without a password gets the one from PPSH_ADMIN_PASSWORD in .env.
// The password itself is never in the code or in Git, only its BCrypt hash ends up in the database.
@Component
@Order(0) // before MenuDataLoader (1) and TestOrderSeeder (2)
public class FirstPasswordInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(FirstPasswordInitializer.class);

    private final StaffService staff;
    private final String firstPassword;

    public FirstPasswordInitializer(StaffService staff, @Value("${ppsh.admin.password:}") String firstPassword) {
        this.staff = staff;
        this.firstPassword = firstPassword;
    }

    @Override
    public void run(String... args) {
        if (firstPassword.isBlank()) {
            log.warn("PPSH_ADMIN_PASSWORD is not set in .env: managers without a password cannot log in.");
            return;
        }
        int count = staff.setFirstPasswords(firstPassword);
        if (count > 0) log.info("First password set for {} manager(s)", count);
    }
}
