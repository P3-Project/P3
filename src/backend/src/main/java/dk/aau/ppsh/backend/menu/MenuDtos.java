package dk.aau.ppsh.backend.menu;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** The JSON bodies for the manager's menu page (C.3). */
public final class MenuDtos {

    private MenuDtos() {}

    // POST /api/menu and PUT /api/menu/{id}: the same fields
    public record MenuItemRequest(
            @Size(max = 10) String dishNumber, // optional, e.g. "24" or "2A"
            @NotBlank(message = "Navn er påkrævet") @Size(max = 100) String name,
            @NotNull(message = "Pris er påkrævet") @Min(value = 0, message = "Prisen kan ikke være negativ") Integer price,
            @NotBlank(message = "Kategori er påkrævet") @Size(max = 50) String category,
            @Size(max = 500) String dishDescription,
            @NotNull @Pattern(regexp = "PIZZA|GRILL", message = "Vælg pizza- eller grillkøkken") String station) {}

    // PUT /api/menu/{id}/out-of-stock
    public record OutOfStockRequest(@NotNull Boolean outOfStock) {}
}
