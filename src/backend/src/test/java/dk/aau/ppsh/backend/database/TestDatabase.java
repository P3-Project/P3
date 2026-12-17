package dk.aau.ppsh.backend.database;


import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.postgresql.PostgreSQLContainer;

// A fresh PostgreSQL 18 for tests that start the whole backend (Testcontainers).
// Spring Boot turns docker compose support off in tests, so without this the backend
// has no database. Flyway then creates the tables and R__test_data fills them,
// and MenuDataLoader loads menu.json, just like a normal start.
@TestConfiguration(proxyBeanMethods = false)
public class TestDatabase {

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgres() {
        return new PostgreSQLContainer("postgres:18");
    }
}