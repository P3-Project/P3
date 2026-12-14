package dk.aau.ppsh.backend.menu;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import dk.aau.ppsh.backend.menu.MenuDtos.MenuItemRequest;

/**
 * The manager's menu rules (C.3): add, edit, remove, sold out.
 * Removing a dish only hides it (archived), because old orders still point to it.
 */
@Service
@Transactional
public class MenuService {

    private final MenuItemRepository menu;

    public MenuService(MenuItemRepository menu) {
        this.menu = menu;
    }

    @Transactional(readOnly = true)
    public List<MenuItem> current() {
        return menu.findByArchivedFalseOrderByItemIdAsc();
    }

    public MenuItem add(MenuItemRequest req) {
        String number = cleanNumber(req.dishNumber());
        checkNumberIsFree(number, null);
        return menu.save(MenuItem.added(number, req.name().trim(), req.price(), req.category().trim(),
                blankToNull(req.dishDescription()), req.station()));
    }

    public MenuItem update(int id, MenuItemRequest req) {
        MenuItem dish = findCurrent(id);
        String number = cleanNumber(req.dishNumber());
        checkNumberIsFree(number, id);
        dish.update(number, req.name().trim(), req.price(), req.category().trim(),
                blankToNull(req.dishDescription()), req.station());
        return dish; // saved at the end of the transaction
    }

    public MenuItem setOutOfStock(int id, boolean outOfStock) {
        MenuItem dish = findCurrent(id);
        dish.setOutOfStock(outOfStock);
        return dish;
    }

    public void remove(int id) {
        findCurrent(id).archive();
    }

    // --- Helpers ---

    private MenuItem findCurrent(int id) {
        return menu.findById(id)
                .filter(m -> !Boolean.TRUE.equals(m.getArchived()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Retten findes ikke"));
    }

    // Two dishes on the menu with the same number would make "search by number" ambiguous for the waiter
    private void checkNumberIsFree(String number, Integer ownId) {
        if (number == null) return;
        menu.findFirstByDishNumberAndArchivedFalse(number)
                .filter(other -> !other.getItemId().equals(ownId))
                .ifPresent(other -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Nummer " + number + " bruges allerede af " + other.getName());
                });
    }

    // " 2a " -> "2A", "" -> null
    private static String cleanNumber(String number) {
        String n = blankToNull(number);
        return n == null ? null : n.toUpperCase();
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
