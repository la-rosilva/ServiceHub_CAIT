package com.example.servicehub.security;

import java.util.List;

import com.example.servicehub.entity.User;
import com.example.servicehub.repository.UserRepository;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

@Component
public class UserJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

	private final UserRepository userRepository;

	public UserJwtAuthenticationConverter(UserRepository userRepository) {
		this.userRepository = userRepository;
	}

	@Override
	public AbstractAuthenticationToken convert(Jwt jwt) throws OAuth2AuthenticationException {
		long userId;
		try {
			userId = Long.parseLong(jwt.getSubject());
		} catch (NumberFormatException exception) {
			throw new InvalidBearerTokenException("Invalid user identity in token");
		}

		User user = userRepository.findByIdAndActiveTrue(userId)
				.orElseThrow(() -> new InvalidBearerTokenException("User is inactive or does not exist"));
		String role = user.getRole().getName();
		if (!role.equals(jwt.getClaimAsString("role"))) {
			throw new InvalidBearerTokenException("User role has changed");
		}

		AuthenticatedUser principal = new AuthenticatedUser(user.getId(), user.getEmail(), role);
		return new UsernamePasswordAuthenticationToken(
				principal,
				null,
				List.of(new SimpleGrantedAuthority("ROLE_" + role)));
	}
}
