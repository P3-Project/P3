package dk.aau.ppsh.backend.menu;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import dk.aau.ppsh.backend.menu.MenuDtos.MenuItemRequest;
import dk.aau.ppsh.backend.menu.MenuDtos.OutOfStockRequest;
import jakarta.validation.Valid;

// The menu. Reading is for everyone, the changes are made from the manager's menu page.
// The rules are in MenuService, this class only translates HTTP.
@RestController
@RequestMapping("/api/menu")
public class MenuItemController {

    private final MenuService service;

    public MenuItemController(MenuService service) {
        this.service = service;
    }

    // GET /api/menu -> every dish still on the menu (removed dishes are left out)
    @GetMapping
    public List<MenuItem> all() {
        return service.current();
    }

    // POST /api/menu -> 201 with the new dish
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MenuItem add(@Valid @RequestBody MenuItemRequest req) {
        return service.add(req);
    }

    // PUT /api/menu/12 -> change name, number, price, category, description or kitchen
    @PutMapping("/{id}")
    public MenuItem update(@PathVariable int id, @Valid @RequestBody MenuItemRequest req) {
        return service.update(id, req);
    }

    // PUT /api/menu/12/out-of-stock {"outOfStock": true} -> sold out tonight
    @PutMapping("/{id}/out-of-stock")
    public MenuItem outOfStock(@PathVariable int id, @Valid @RequestBody OutOfStockRequest req) {
        return service.setOutOfStock(id, req.outOfStock());
    }

    // DELETE /api/menu/12 -> 204. The dish is hidden, not deleted (old orders point to it).
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable int id) {
        service.remove(id);
    }
}
