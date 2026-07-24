package com.campusconnect.operations.config;

import com.campusconnect.operations.security.JwtAuthenticationFilter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Autowired
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(AbstractHttpConfigurer::disable)
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/operations/public/**", "/error").permitAll() // seeder, calendar, public metadata, error endpoint
                .requestMatchers("/ws/**").permitAll() // websocket endpoint
                .requestMatchers("/api/student/grades/**").hasAnyRole("STUDENT", "FACULTY", "ADMIN")
                .requestMatchers("/api/operations/student/attendance/**").hasAnyRole("STUDENT", "FACULTY", "ADMIN")
                .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/materials/upload").hasAnyRole("FACULTY", "ADMIN")
                .requestMatchers(org.springframework.http.HttpMethod.DELETE, "/api/materials/**").hasAnyRole("FACULTY", "ADMIN")
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/materials/course/**").hasAnyRole("STUDENT", "FACULTY", "ADMIN")
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/materials/download/**").hasAnyRole("STUDENT", "FACULTY", "ADMIN")
                .requestMatchers("/api/operations/student/**").hasAnyRole("STUDENT", "ADMIN")
                .requestMatchers("/api/operations/faculty/**").hasAnyRole("FACULTY", "ADMIN")
                .requestMatchers("/api/operations/admin/**").hasRole("ADMIN")
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/faculty/calendar", "/api/faculty/calendar/**").hasAnyRole("FACULTY", "ADMIN")
                .requestMatchers("/api/faculty/calendar", "/api/faculty/calendar/**").hasRole("ADMIN")
                .requestMatchers("/api/faculty/**").hasAnyRole("FACULTY", "ADMIN")
                .requestMatchers("/api/operations/snapshot").hasAnyRole("FACULTY", "ADMIN")
                .anyRequest().authenticated()
            )
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of("http://localhost:*", "http://127.0.0.1:*")); // Allow local origins with credentials
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
