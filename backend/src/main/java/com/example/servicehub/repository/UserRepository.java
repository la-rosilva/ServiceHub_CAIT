package com.example.servicehub.repository;

import java.util.List;
import java.util.Optional;

import com.example.servicehub.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {

	Optional<User> findByEmailIgnoreCase(String email);

	boolean existsByEmailIgnoreCase(String email);

	List<User> findAllByRole_NameOrderByIdAsc(String roleName);

	@EntityGraph(attributePaths = "role")
	Optional<User> findByIdAndActiveTrue(Long id);
}
