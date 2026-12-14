package dk.aau.ppsh.backend.menu;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MenuItemRepository extends JpaRepository<MenuItem, Integer>{

    // The menu everyone sees: removed (archived) dishes are left out.
    // Spring writes the SQL from the method name: WHERE archived = false ORDER BY item_id (the order of the printed menu)
    List<MenuItem> findByArchivedFalseOrderByItemIdAsc();

    // A dish by its menu number ("24", "2A"). "First" and "ArchivedFalse": a removed dish and its
    // replacement may share a number, and then the one still on the menu is the right one.
    Optional<MenuItem> findFirstByDishNumberAndArchivedFalse(String dishNumber);
}
