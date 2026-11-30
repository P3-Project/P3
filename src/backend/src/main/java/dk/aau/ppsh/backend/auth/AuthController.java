package dk.aau.ppsh.backend.auth;

import dk.aau.ppsh.backend.staff.Staff;
import dk.aau.ppsh.backend.staff.StaffRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;


@RestController
@RequestMapping("/api/auth")
public class AuthController {
    // The frontend shows the password field when it gets exactly this message (lib/auth.ts)
    public static final String PASSWORD_REQUIRED = "Skriv din adgangskode";

    public record LoginRequest(@NotBlank String staffNumber, String password) {}

    private final StaffRepository staff;
    private final PasswordEncoder passwords;
    private final SecurityContextRepository contexts;
    private final SecurityContextHolderStrategy holder = SecurityContextHolder.getContextHolderStrategy();
    private final SecurityContextLogoutHandler logoutHandler = new SecurityContextLogoutHandler();

    public AuthController(StaffRepository staff, PasswordEncoder passwords, SecurityContextRepository contexts) {
        this.staff = staff;
        this.passwords = passwords;
        this.contexts = contexts;
    }

    // POST /api/auth/login  { "staffNumber": "S002" }       -> waiter / kitchen
    // POST /api/auth/login  { "staffNumber": "S001", "password": "..." }   -> owner
    @PostMapping("/login")
    public StaffPrincipal login(@Valid @RequestBody LoginRequest req,
                                HttpServletRequest request, HttpServletResponse response) {
        Staff found = staff.findByStaffNumberIgnoreCase(req.staffNumber().trim())
                .filter(s -> Boolean.TRUE.equals(s.getActive())) // inactive staff can't log in
                .orElseThrow(() -> unauthorized("Ukendt medarbejdernummer"));

        // Only the owner needs a password (group decision: fast login on the iPads)
        if ("MANAGER".equals(found.getRole())) {
            if (req.password() == null || req.password().isBlank()) throw unauthorized(PASSWORD_REQUIRED);
            if (found.getPasswordHash() == null || !passwords.matches(req.password(), found.getPasswordHash())) {
                throw unauthorized("Forkert adgangskode");
            }
        }

        StaffPrincipal me = StaffPrincipal.of(found);
        Authentication auth = UsernamePasswordAuthenticationToken.authenticated(me, null, me.authorities());

        // New session id after login, so an id someone saw before the login is worthless
        request.getSession();
        request.changeSessionId();

        // Save the login in the session; the browser keeps it as a cookie
        SecurityContext context = holder.createEmptyContext();
        context.setAuthentication(auth);
        holder.setContext(context);
        contexts.saveContext(context, request, response);
        return me;
    }

    // GET /api/auth/me -> who is logged in on this device (401 if nobody)
    @GetMapping("/me")
    public StaffPrincipal me(@AuthenticationPrincipal StaffPrincipal me) {
        return me;
    }

    // POST /api/auth/logout -> ends the session
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request, HttpServletResponse response, Authentication auth) {
        logoutHandler.logout(request, response, auth);
    }

    private static ResponseStatusException unauthorized(String message) {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, message);
    }
}
