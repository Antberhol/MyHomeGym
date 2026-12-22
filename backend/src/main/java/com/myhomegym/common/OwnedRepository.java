package com.myhomegym.common;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.NoRepositoryBean;
import org.springframework.transaction.annotation.Transactional;

@NoRepositoryBean
public interface OwnedRepository<E extends OwnedEntity> extends JpaRepository<E, String> {

    List<E> findAllByOwnerId(Long ownerId);

    Optional<E> findByIdAndOwnerId(String id, Long ownerId);

    /** De los ids dados, los que ya existen, sean del usuario que sean. */
    @Query("select e.id from #{#entityName} e where e.id in :ids")
    Set<String> findExistingIds(Collection<String> ids);

    @Transactional
    void deleteAllByOwnerId(Long ownerId);
}
