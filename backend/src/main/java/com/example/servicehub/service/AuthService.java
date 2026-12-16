package com.example.servicehub.service;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import com.example.servicehub.dto.AuthTokenResponse;
import com.example.servicehub.dto.LoginRequest;
import com.example.servicehub.dto.RegisterRequest;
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
public class AuthService {

	private final UserRepository userRepository;
	private final RoleRepository roleRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;

	public AuthService(
			UserRepository userRepository,
			RoleRepository roleRepository,
			PasswordEncoder passwordEncoder,
			JwtService jwtService) {
		this.userRepository = userRepository;
		this.roleRepository = roleRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtService = jwtService;
	}

	@Transactional
	public UserResponse register(RegisterRequest request) {
		String email = normalizeEmail(request.email());
		if (userRepository.existsByEmailIgnoreCase(email)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
		}
		validateBcryptPasswordLength(request.password());

		Role userRole = roleRepository.findByName("USER")
				.orElseThrow(() -> new IllegalStateException("Required USER role is missing from the database"));
		User user = userRepository.saveAndFlush(new User(
				request.fullName().trim(),
				email,
				passwordEncoder.encode(request.password()),
				userRole));
		return toResponse(user);
	}

	@Transactional(readOnly = true)
	public AuthTokenResponse login(LoginRequest request) {
		if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
			throw invalidCredentials();
		}
		User user = userRepository.findByEmailIgnoreCase(normalizeEmail(request.email()))
				.orElseThrow(this::invalidCredentials);
		if (!user.isActive() || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
			throw invalidCredentials();
		}
		return jwtService.issueToken(user);
	}

	@Transactional(readOnly = true)
	public UserResponse me(com.example.servicehub.security.AuthenticatedUser authenticatedUser) {
		User user = userRepository.findByIdAndActiveTrue(authenticatedUser.id())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user is inactive"));
		return toResponse(user);
	}

	private void validateBcryptPasswordLength(String password) {
		if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must not exceed 72 UTF-8 bytes");
		}
	}

	private String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	private ResponseStatusException invalidCredentials() {
		return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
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
