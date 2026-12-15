package com.example.servicehub.service;

import java.time.Duration;
import java.time.Instant;

import com.example.servicehub.dto.AuthTokenResponse;
import com.example.servicehub.entity.User;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

	private final JwtEncoder jwtEncoder;
	private final Duration expiration;

	public JwtService(JwtEncoder jwtEncoder, Duration jwtExpiration) {
		this.jwtEncoder = jwtEncoder;
		this.expiration = jwtExpiration;
	}

	public AuthTokenResponse issueToken(User user) {
		Instant issuedAt = Instant.now();
		Instant expiresAt = issuedAt.plus(expiration);
		JwtClaimsSet claims = JwtClaimsSet.builder()
				.issuer("servicehub")
				.subject(user.getId().toString())
				.issuedAt(issuedAt)
				.expiresAt(expiresAt)
				.claim("role", user.getRole().getName())
				.build();
		JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
		String token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
		return new AuthTokenResponse(token, "Bearer", expiresAt, user.getRole().getName());
	}
}
