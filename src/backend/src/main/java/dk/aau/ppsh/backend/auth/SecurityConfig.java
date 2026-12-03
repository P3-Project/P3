package dk.aau.ppsh.backend.auth;

import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

// Who may call which endpoint. Every request to /api must come from a logged-in staff member.
@Configuration
public class SecurityConfig {
    
    @Bean
    SecurityFilterChain secrutiyFilterChain(HttpSecurity http, SecurityContextRepository contexts) throws Exception {
        http
        //the logged-in staff member is kept in the HTTP session (a cookie in the browser)
        .securityContext(sc -> sc.securityContextRepository(contexts))

        // No login form or browser pop-up: The react app logs in through /api/auth/login
        .formLogin(AbstractHttpConfigurer::disable)
        .httpBasic(AbstractHttpConfigurer::disable)
        .logout(AbstractHttpConfigurer::disable) // Our own endpoint, see AuthController

        // CSRF tokes are not used. Instead, the session cookie is SameSite=Strict
        // (application.properties), so a browser never sends it along from another website.
        .csrf(AbstractHttpConfigurer::disable)

        // Not logged in -> plain 401 (the frontend then shows the login page), no redirect
        .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))

        .authorizeHttpRequests(auth -> auth
            // Springøs error page must be reachable, or the Danish error messages get lost
            .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
            .requestMatchers("/error").permitAll()

            //Logging in is the only thing you may do without being logged in
            .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
            .requestMatchers("/api/auth/**").authenticated()

            // The kitchen screeens
            .requestMatchers("/api/kitchen/**").hasAnyRole("KITCHEN", "MANAGER")

            // The waiter screens: orders, tables and reservations
            .requestMatchers("/api/orders/**", "/api/tables/**", "/api/reservations/**")
                .hasAnyRole("WAITER", "MANAGER")

            // Personale data about staff and customers: only the owner
            .requestMatchers("/api/staff/**", "/api/customers/**").hasAnyRole("MANAGER")

            //Everyone who is logged in may read the menu
            .requestMatchers(HttpMethod.GET, "/api/menu/**").permitAll()
            .requestMatchers("/api/menu/**").authenticated()

            // Anything not listed above is closed, so a new endpoint is never open by mistake
            .anyRequest().denyAll());
        
            return http.build();
    }

    // Stores the login in the HTTP session, so the browser stays loggin in between requests
    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    // BCrypt: passwords are stored as a slow, salted hash, never as plain text
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
