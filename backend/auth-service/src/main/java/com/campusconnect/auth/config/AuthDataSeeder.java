package com.campusconnect.auth.config;

import com.campusconnect.auth.model.UserCredentials;
import com.campusconnect.auth.repository.UserCredentialsRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import java.util.Optional;

@Component
@ConditionalOnProperty(prefix = "app", name = "seed", havingValue = "true", matchIfMissing = true)
public class AuthDataSeeder implements CommandLineRunner {
    private final UserCredentialsRepository credentialsRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthDataSeeder(UserCredentialsRepository credentialsRepository, PasswordEncoder passwordEncoder) {
        this.credentialsRepository = credentialsRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedCredential("mythreyan@university.edu", "StudentPass123", "student", "21CS045");
        seedCredential("sajahan@campus.edu", "StudentPass123", "student", "21CS046");
        seedCredential("faculty1@campus.edu", "StudentPass123", "faculty", "FAC001");
        seedCredential("faculty2@campus.edu", "StudentPass123", "faculty", "FAC002");
        seedCredential("faculty3@campus.edu", "StudentPass123", "faculty", "FAC003");
        seedCredential("admin@demo.com", "admin123", "admin", "ADM001");
        seedCredential("student1@campus.edu", "StudentPass123", "student", "STU001");
        seedCredential("student2@campus.edu", "StudentPass123", "student", "STU002");
    }

    private void seedCredential(String email, String password, String role, String registrationNo) {
        var existingByRegistration = credentialsRepository.findByRegistrationNo(registrationNo);
        var existingByEmail = credentialsRepository.findByEmailIgnoreCase(email);

        if (existingByRegistration.isPresent() || existingByEmail.isPresent()) {
            return;
        }

        UserCredentials credentials = UserCredentials.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode(password))
                .role(role)
                .registrationNo(registrationNo)
                .build();
        credentialsRepository.save(credentials);
    }
}
