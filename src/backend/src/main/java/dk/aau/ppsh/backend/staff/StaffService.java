package dk.aau.ppsh.backend.staff;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import dk.aau.ppsh.backend.staff.StaffDtos.CreateStaffRequest;
import dk.aau.ppsh.backend.staff.StaffDtos.LoginRequest;
import dk.aau.ppsh.backend.staff.StaffDtos.UpdateStaffRequest;

/**
 * The rules about staff: who can log in, and how the manager adds and changes staff.
 * The controller only translates HTTP.
 *
 * NOTE: the password is checked at login, but the other endpoints are still open (no Spring
 * Security). This is a simple check for the prototype, not real access control (Section 13.5.1).
 */
@Service
@Transactional
public class StaffService {

    private static final int MIN_PASSWORD_LENGTH = 6;

    private final StaffRepository staff;
    // BCrypt: a slow, salted hash, so the database never contains the password itself
    private final PasswordEncoder passwords = new BCryptPasswordEncoder();

    public StaffService(StaffRepository staff) {
        this.staff = staff;
    }

    // --- Login ---

    // Waiters and kitchen staff: the staff number is enough (group decision).
    // Managers: the password must match the stored hash.
    @Transactional(readOnly = true)
    public Staff login(LoginRequest req) {
        Staff s = staff.findByStaffNumberIgnoreCase(req.staffNumber().trim())
                .filter(found -> Boolean.TRUE.equals(found.getActive()))
                .orElseThrow(() -> unauthorized("Ukendt medarbejdernummer"));

        if ("MANAGER".equals(s.getRole())) {
            if (s.getPasswordHash() == null) {
                throw unauthorized("Der er ikke sat en adgangskode for denne leder endnu");
            }
            if (req.password() == null || !passwords.matches(req.password(), s.getPasswordHash())) {
                throw unauthorized("Forkert adgangskode");
            }
        }
        return s;
    }

    // --- The staff page (manager) ---

    @Transactional(readOnly = true)
    public List<Staff> list() {
        return staff.findAllByOrderByStaffNumberAsc();
    }

    // New staff member. The backend picks the next id and staff number (S001, S002, ... S006),
    // so the manager only types the name and role and then gives the number to the employee.
    public Staff create(CreateStaffRequest req) {
        List<Staff> everyone = staff.findAll();
        int nextId = everyone.stream().mapToInt(Staff::getStaffId).max().orElse(0) + 1;
        String number = nextStaffNumber(everyone);

        Staff s = new Staff(nextId, number, req.name().trim(), req.role());
        if ("MANAGER".equals(req.role())) {
            s.setPasswordHash(hash(requirePassword(req.password())));
        }
        return staff.save(s);
    }

    // Change name, role or active. A manager also needs a password; when someone stops
    // being a manager, the password is removed (only managers log in with one).
    public Staff update(int id, UpdateStaffRequest req) {
        Staff s = staff.findById(id).orElseThrow(() -> notFound("Medarbejderen findes ikke"));

        boolean staysActiveManager = "MANAGER".equals(req.role()) && req.active();
        if (isActiveManager(s) && !staysActiveManager && countActiveManagers() == 1) {
            // Otherwise nobody could log in to the manager page again
            throw conflict("Der skal være mindst én aktiv leder");
        }

        s.setName(req.name().trim());
        s.setRole(req.role());
        s.setActive(req.active());

        if ("MANAGER".equals(req.role())) {
            boolean newPassword = req.password() != null && !req.password().isBlank();
            if (newPassword) {
                s.setPasswordHash(hash(requirePassword(req.password())));
            } else if (s.getPasswordHash() == null) {
                throw badRequest("En leder skal have en adgangskode");
            }
        } else {
            s.setPasswordHash(null);
        }
        return s; // saved automatically at the end of the transaction
    }

    // --- At startup ---

    // Gives every manager without a password the first password from .env (PPSH_ADMIN_PASSWORD).
    // Returns how many were set, for the log.
    public int setFirstPasswords(String firstPassword) {
        List<Staff> without = staff.findByRoleAndPasswordHashIsNull("MANAGER");
        for (Staff manager : without) {
            manager.setPasswordHash(hash(firstPassword));
        }
        return without.size();
    }

    // ---------- Helpers ----------

    // "S005" is the highest -> "S006". Numbers that don't look like S + digits are ignored.
    private static String nextStaffNumber(List<Staff> everyone) {
        int highest = everyone.stream()
                .map(Staff::getStaffNumber)
                .filter(n -> n != null && n.matches("[Ss]\\d+"))
                .mapToInt(n -> Integer.parseInt(n.substring(1)))
                .max().orElse(0);
        return String.format("S%03d", highest + 1);
    }

    private static boolean isActiveManager(Staff s) {
        return "MANAGER".equals(s.getRole()) && Boolean.TRUE.equals(s.getActive());
    }

    private long countActiveManagers() {
        return staff.findAll().stream().filter(StaffService::isActiveManager).count();
    }

    private static String requirePassword(String password) {
        if (password == null || password.length() < MIN_PASSWORD_LENGTH) {
            throw badRequest("Adgangskoden skal være mindst " + MIN_PASSWORD_LENGTH + " tegn");
        }
        return password;
    }

    private String hash(String password) {
        return passwords.encode(password);
    }

    private static ResponseStatusException unauthorized(String message) {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, message);
    }

    private static ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
