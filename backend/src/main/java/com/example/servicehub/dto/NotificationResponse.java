package com.example.servicehub.dto;

import java.time.LocalDateTime;

public record NotificationResponse(
		Long id,
		Long userId,
		Long requestId,
		String message,
		boolean read,
		LocalDateTime createdAt) {
}
