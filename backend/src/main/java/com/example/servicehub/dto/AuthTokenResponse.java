package com.example.servicehub.dto;

import java.time.Instant;

public record AuthTokenResponse(String accessToken, String tokenType, Instant expiresAt, String role) {
}
