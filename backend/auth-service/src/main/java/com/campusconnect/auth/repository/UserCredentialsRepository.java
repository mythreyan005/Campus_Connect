package com.campusconnect.auth.repository;

import com.campusconnect.auth.model.UserCredentials;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserCredentialsRepository extends JpaRepository<UserCredentials, Long> {
    Optional<UserCredentials> findByEmail(String email);
    Optional<UserCredentials> findByEmailIgnoreCase(String email);
    Optional<UserCredentials> findByRegistrationNo(String registrationNo);
    @org.springframework.transaction.annotation.Transactional
    void deleteByRegistrationNo(String registrationNo);
}
