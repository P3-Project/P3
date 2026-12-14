package dk.aau.ppsh.backend.staff;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import dk.aau.ppsh.backend.staff.StaffDtos.CreateStaffRequest;
import dk.aau.ppsh.backend.staff.StaffDtos.LoginRequest;
import dk.aau.ppsh.backend.staff.StaffDtos.UpdateStaffRequest;
import jakarta.validation.Valid;

// The rules are in StaffService, this class only translates HTTP.
// The password hash is never sent (@JsonIgnore on Staff).
@RestController
@RequestMapping("/api/staff")
public class StaffController {

    private final StaffService service;

    public StaffController(StaffService service) {
        this.service = service;
    }

    // GET /api/staff -> everyone, sorted by staff number
    @GetMapping
    public List<Staff> getAllStaff() {
        return service.list();
    }

    // POST /api/staff/login -> the staff member, or 401 with a Danish message
    @PostMapping("/login")
    public Staff login(@Valid @RequestBody LoginRequest req) {
        return service.login(req);
    }

    // POST /api/staff -> 201 Created with the new staff member (incl. the new staff number)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Staff create(@Valid @RequestBody CreateStaffRequest req) {
        return service.create(req);
    }

    // PUT /api/staff/3 -> change name, role, active (and a manager's password)
    @PutMapping("/{id}")
    public Staff update(@PathVariable int id, @Valid @RequestBody UpdateStaffRequest req) {
        return service.update(id, req);
    }
}
