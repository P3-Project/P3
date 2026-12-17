package dk.aau.ppsh.backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@SpringBootTest
@Import(dk.aau.ppsh.backend.database.TestDatabase.class) // the backend needs a database to start
class BackendApplicationTests {

	@Test
	void contextLoads() {
	}

}