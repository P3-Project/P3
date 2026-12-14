package dk.aau.ppsh.backend.staff;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** The JSON bodies for the staff endpoints. */
public final class StaffDtos {

    private StaffDtos() {}

    private static final String ROLES = "MANAGER|WAITER|KITCHEN";

    // POST /api/staff/login. The password is only checked for managers.
    public record LoginRequest(
            @NotBlank(message = "Skriv dit medarbejdernummer") String staffNumber,
            String password) {}

    // POST /api/staff. The staff number is made by the backend (next free "S0xx").
    // A manager must get a password right away, otherwise they could not log in.
    public record CreateStaffRequest(
            @NotBlank(message = "Navn er påkrævet") @Size(max = 100) String name,
            @NotNull @Pattern(regexp = ROLES, message = "Ukendt rolle") String role,
            String password) {}

    // PUT /api/staff/{id}. password: only when a manager gets a new one, otherwise null.
    public record UpdateStaffRequest(
            @NotBlank(message = "Navn er påkrævet") @Size(max = 100) String name,
            @NotNull @Pattern(regexp = ROLES, message = "Ukendt rolle") String role,
            @NotNull Boolean active,
            String password) {}
}
