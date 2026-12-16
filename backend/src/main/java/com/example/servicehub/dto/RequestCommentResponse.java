package com.example.servicehub.dto;

import java.time.LocalDateTime;

public record RequestCommentResponse(
		Long id,
		Long requestId,
		Long authorId,
		String body,
		boolean internal,
		LocalDateTime createdAt) {
}
