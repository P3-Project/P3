package dk.aau.ppsh.backend.reservation;


import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;


import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.MethodArgumentNotValidException;


import dk.aau.ppsh.backend.staff.StaffRepository;
import dk.aau.ppsh.backend.tables.RestaurantTableRepository;
import dk.aau.ppsh.backend.tables.reservation.ReservationTableRepository;


@ExtendWith(MockitoExtension.class)
class ReservationControllerTest {


@Mock ReservationRepository reservations;
@Mock ReservationTableRepository reservationTables;
@Mock RestaurantTableRepository tables;
@Mock StaffRepository staff; // only used when a reservation says who registered it
private MockMvc mvc;


@BeforeEach
void setUp() {

ReservationService service = new ReservationService(reservations, reservationTables, tables, staff);
mvc = MockMvcBuilders.standaloneSetup(new ReservationController(service)).build();
}

// JSON form sends; if null, then it is missing.

private static String body(String name, String date, String time, Integer guests) {
    return """
            {"customerName": %s, "resDate": %s, "resTime": %s, "numberOfGuests": %s}
            """.formatted(q(name), q(date), q(time), guests);
}
private static String q(String s) { return s == null ? "null" : "\"" + s + "\""; }

private void expect400(String json, String field, String message) throws Exception {
    MvcResult result = mvc.perform(post("/api/reservations").contentType(MediaType.APPLICATION_JSON).content(json)).andReturn();
    assertEquals(400, result.getResponse().getStatus());
    var ex = assertInstanceOf(MethodArgumentNotValidException.class, result.getResolvedException());
    assertEquals(message, ex.getBindingResult().getFieldError(field).getDefaultMessage());
    verify(reservations, never()).save(any());
}

// C1: A reservation without a name gives 400. 
@Test @DisplayName("C1: no name gives 400 with a message")
void c1() throws Exception {
        expect400(body(null, "2026-12-01", "19:00", 2), "customerName", "Navn er påkrævet");
}
// C2: A reservation without a date or a time gives 400. 
@Test @DisplayName("C2: no date or time gives 400")
void c2() throws Exception {
        expect400(body("Mette", null, "19:00", 2), "resDate", "Dato er påkrævet");
         expect400(body("Mette", "2026-12-01", null,  2), "resTime", "Tidspunkt er påkrævet");
}
// C3: A reservation without any guests gives 400. 
@Test @DisplayName("C3: 0 guests gives 400 with a message")
void c3() throws Exception {
        expect400(body("Mette", "2026-12-01", "19:00", 0), "numberOfGuests", "Der skal være mindst én gæst");
}

// C4: Valid reservation is saved as booked for a length of 120 minutes, without a table. 
@Test @DisplayName("C4: a valid reservation is booked for 120 minutes, without a table")
void c4() throws Exception {
       when(reservations.save(any(Reservation.class))).thenAnswer(inv -> {
        Reservation r = inv.getArgument(0);
        r.setReservationId(7);
        return r;
       });
       mvc.perform(post("/api/reservations").contentType(MediaType.APPLICATION_JSON).content(body("Mette", "2026-12-01", "19:00", 2)))
       .andExpect(status().isOk())
       .andExpect(jsonPath("$.status").value("booked"))
       .andExpect(jsonPath("$.duration").value(120))
       .andExpect(jsonPath("$.tables").isEmpty());
       }

// C5: An unknown reservation will give 404, and cancelling a completed reservation will give 409. 
@Test @DisplayName("C5: 404 and 409 keep their status and message")
void c5() throws Exception {
when(reservations.findById(99)).thenReturn(Optional.empty());
mvc.perform(post("/api/reservations/99/left"))
.andExpect(status().isNotFound())
.andExpect(status().reason("Reservation 99 findes ikke"));

 
Reservation done = new Reservation();
done.setStatus("completed");
when(reservations.findById(5)).thenReturn(Optional.of(done));
mvc.perform(delete("/api/reservations/5"))
       .andExpect(status().isConflict())
       .andExpect(status().reason("Reservationen er completed, den skal være booked"));

    }

}