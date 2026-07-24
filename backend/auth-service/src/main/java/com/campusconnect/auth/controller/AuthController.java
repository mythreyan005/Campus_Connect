package com.campusconnect.auth.controller;

import com.campusconnect.auth.model.UserCredentials;
import com.campusconnect.auth.repository.UserCredentialsRepository;
import com.campusconnect.auth.security.JwtTokenProvider;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserCredentialsRepository credentialsRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtTokenProvider tokenProvider;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (credentialsRepository.findByEmailIgnoreCase(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Email already registered."));
        }

        String role = request.getRole().toLowerCase();
        String defaultPassword = "student123";
        if ("faculty".equalsIgnoreCase(role)) {
            defaultPassword = "faculty123";
        } else if ("admin".equalsIgnoreCase(role)) {
            defaultPassword = "admin123";
        }

        UserCredentials credentials = UserCredentials.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode(defaultPassword))
                .role(role)
                .registrationNo(request.getRegistrationNo())
                .build();

        credentialsRepository.save(credentials);
        return ResponseEntity.ok(new MessageResponse("User registered successfully."));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        Optional<UserCredentials> optCredentials = credentialsRepository.findByEmailIgnoreCase(request.getEmail().trim().toLowerCase());
        
        if (optCredentials.isEmpty() || !passwordEncoder.matches(request.getPassword(), optCredentials.get().getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new MessageResponse("Invalid email or password."));
        }

        UserCredentials user = optCredentials.get();
        String token = tokenProvider.generateToken(user.getEmail(), user.getRole(), user.getRegistrationNo());

        return ResponseEntity.ok(new AuthResponse(token, user.getEmail(), user.getRole(), user.getRegistrationNo()));
    }

    @PostMapping("/sync")
    public ResponseEntity<?> sync(@RequestBody SyncCredentialsRequest request) {
        // Find existing or update
        String email = request.getEmail().trim().toLowerCase();
        Optional<UserCredentials> existing = credentialsRepository.findByEmailIgnoreCase(email);
        UserCredentials credentials;
        
        String role = request.getRole().toLowerCase();
        String defaultPassword = "student123";
        if ("faculty".equalsIgnoreCase(role)) {
            defaultPassword = "faculty123";
        } else if ("admin".equalsIgnoreCase(role)) {
            defaultPassword = "admin123";
        }

        if (existing.isPresent()) {
            credentials = existing.get();
            credentials.setPasswordHash(passwordEncoder.encode(defaultPassword));
            credentials.setRole(role);
            credentials.setRegistrationNo(request.getRegistrationNo());
        } else {
            credentials = UserCredentials.builder()
                    .email(email)
                    .passwordHash(passwordEncoder.encode(defaultPassword))
                    .role(role)
                    .registrationNo(request.getRegistrationNo())
                    .build();
        }

        credentialsRepository.save(credentials);

        // Programmatically append to AuthDataSeeder if it is student or faculty
        if ("student".equalsIgnoreCase(role) || "faculty".equalsIgnoreCase(role)) {
            appendToAuthSeeder(email, defaultPassword, role, request.getRegistrationNo());
        }

        return ResponseEntity.ok(new MessageResponse("Credentials synced successfully."));
    }

    @DeleteMapping("/delete/{registrationNo}")
    public ResponseEntity<?> deleteCredentials(@PathVariable String registrationNo) {
        credentialsRepository.deleteByRegistrationNo(registrationNo);
        removeFromAuthSeeder(registrationNo);
        return ResponseEntity.ok(new MessageResponse("Credentials deleted successfully."));
    }

    @PutMapping("/update/{oldRegNo}")
    public ResponseEntity<?> updateCredentials(@PathVariable String oldRegNo, @RequestBody UpdateCredentialsRequest request) {
        Optional<UserCredentials> opt = credentialsRepository.findByRegistrationNo(oldRegNo);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Credentials not found."));
        }
        UserCredentials creds = opt.get();

        // Remove old seeder line
        removeFromAuthSeeder(oldRegNo);

        creds.setEmail(request.getEmail().trim().toLowerCase());
        
        String role = creds.getRole().toLowerCase();
        String defaultPassword = "student123";
        if ("faculty".equalsIgnoreCase(role)) {
            defaultPassword = "faculty123";
        } else if ("admin".equalsIgnoreCase(role)) {
            defaultPassword = "admin123";
        }

        creds.setPasswordHash(passwordEncoder.encode(defaultPassword));
        creds.setRegistrationNo(request.getRegistrationNo());
        credentialsRepository.save(creds);

        // Append new seeder line
        if ("student".equalsIgnoreCase(creds.getRole()) || "faculty".equalsIgnoreCase(creds.getRole())) {
            appendToAuthSeeder(creds.getEmail(), defaultPassword, creds.getRole(), creds.getRegistrationNo());
        }

        return ResponseEntity.ok(new MessageResponse("Credentials updated successfully."));
    }


    private void removeFromAuthSeeder(String registrationNo) {
        try {
            java.io.File seederFile = locateSeederFile("AuthDataSeeder.java");
            if (seederFile == null || !seederFile.exists()) {
                return;
            }

            java.util.List<String> lines = java.nio.file.Files.readAllLines(seederFile.toPath());
            lines.removeIf(line -> line.contains("seedCredential(") && line.contains("\"" + registrationNo + "\""));
            java.nio.file.Files.write(seederFile.toPath(), lines);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void appendToAuthSeeder(String email, String password, String role, String registrationNo) {
        try {
            java.io.File seederFile = locateSeederFile("AuthDataSeeder.java");
            if (seederFile == null || !seederFile.exists()) {
                return;
            }

            String content = java.nio.file.Files.readString(seederFile.toPath());
            
            // Avoid duplicate seeding
            if (content.contains("\"" + registrationNo + "\"") || content.contains("\"" + email + "\"")) {
                return;
            }

            int runIndex = content.indexOf("public void run(");
            if (runIndex == -1) return;

            int braceCount = 0;
            int insertIndex = -1;
            for (int i = runIndex; i < content.length(); i++) {
                char c = content.charAt(i);
                if (c == '{') {
                    braceCount++;
                } else if (c == '}') {
                    braceCount--;
                    if (braceCount == 0) {
                        insertIndex = i;
                        break;
                    }
                }
            }

            if (insertIndex != -1) {
                String indent = "        ";
                String newLine = indent + String.format("seedCredential(\"%s\", \"%s\", \"%s\", \"%s\");\n",
                        email, password, role, registrationNo);
                
                String newContent = content.substring(0, insertIndex) + newLine + content.substring(insertIndex);
                java.nio.file.Files.writeString(seederFile.toPath(), newContent);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private java.io.File locateSeederFile(String filename) {
        java.io.File current = new java.io.File(".").getAbsoluteFile();
        while (current != null) {
            java.io.File backend = new java.io.File(current, "backend");
            if (backend.exists() && backend.isDirectory()) {
                java.io.File found = findFileOnlyInSrc(backend, filename);
                if (found != null) return found;
            }
            java.io.File src = new java.io.File(current, "src");
            if (src.exists() && src.isDirectory()) {
                java.io.File found = findFileOnlyInSrc(src, filename);
                if (found != null) return found;
            }
            current = current.getParentFile();
        }
        return null;
    }

    private java.io.File findFileOnlyInSrc(java.io.File dir, String filename) {
        if (dir == null || !dir.exists()) return null;
        String name = dir.getName();
        if (name.equals("target") || name.equals("node_modules") || name.equals(".git") || name.equals("dist") || name.equals("build")) {
            return null;
        }
        if (dir.isFile()) {
            return name.equals(filename) ? dir : null;
        }
        java.io.File[] files = dir.listFiles();
        if (files == null) return null;
        for (java.io.File f : files) {
            java.io.File found = findFileOnlyInSrc(f, filename);
            if (found != null) return found;
        }
        return null;
    }

    // Nested DTOs
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RegisterRequest {
        private String email;
        private String password;
        private String role; // STUDENT, FACULTY, ADMIN
        private String registrationNo;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LoginRequest {
        private String email;
        private String password;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SyncCredentialsRequest {
        private String email;
        private String password;
        private String role;
        private String registrationNo;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class AuthResponse {
        private String token;
        private String email;
        private String role;
        private String registrationNo;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class MessageResponse {
        private String message;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateCredentialsRequest {
        private String email;
        private String password;
        private String registrationNo;
    }
}
