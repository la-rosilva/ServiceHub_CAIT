package com.example.servicehub.service;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

import com.example.servicehub.dto.CreateAgentRequest;
import com.example.servicehub.dto.UserResponse;
import com.example.servicehub.entity.Role;
import com.example.servicehub.entity.User;
import com.example.servicehub.repository.RoleRepository;
import com.example.servicehub.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AgentService {

	private final UserRepository userRepository;
	private final RoleRepository roleRepository;
	private final PasswordEncoder passwordEncoder;

	public AgentService(
			UserRepository userRepository,
			RoleRepository roleRepository,
			PasswordEncoder passwordEncoder) {
		this.userRepository = userRepository;
		this.roleRepository = roleRepository;
		this.passwordEncoder = passwordEncoder;
	}

	@Transactional(readOnly = true)
	public List<UserResponse> findAll() {
		return userRepository.findAllByRole_NameOrderByIdAsc("AGENT").stream()
				.map(this::toResponse)
				.toList();
	}

	@Transactional
	public UserResponse create(CreateAgentRequest request) {
		String email = normalizeEmail(request.email());
		if (userRepository.existsByEmailIgnoreCase(email)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
		}
		if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must not exceed 72 UTF-8 bytes");
		}

		Role agentRole = roleRepository.findByName("AGENT")
				.orElseThrow(() -> new IllegalStateException("Required AGENT role is missing from the database"));
		User agent = userRepository.saveAndFlush(new User(
				request.fullName().trim(),
				email,
				passwordEncoder.encode(request.password()),
				agentRole));
		return toResponse(agent);
	}

	@Transactional
	public UserResponse changeActive(long id, boolean active) {
		User agent = userRepository.findById(id)
				.filter(user -> "AGENT".equals(user.getRole().getName()))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Agent not found"));
		agent.setActive(active);
		return toResponse(agent);
	}

	private String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	private UserResponse toResponse(User user) {
		return new UserResponse(
				user.getId(),
				user.getFullName(),
				user.getEmail(),
				user.getRole().getName(),
				user.isActive());
	}
}
