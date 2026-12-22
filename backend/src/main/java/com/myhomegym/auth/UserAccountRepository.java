package com.myhomegym.auth;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {

    Optional<UserAccount> findByUsernameIgnoreCase(String username);

    boolean existsByUsernameIgnoreCase(String username);

    /** Vacío si la cuenta ya no existe. Se consulta en cada petición: solo lee un número por clave primaria. */
    @Query("select coalesce(u.sessionVersion, 0) from UserAccount u where u.id = :id")
    Optional<Integer> findSessionVersion(Long id);
}
