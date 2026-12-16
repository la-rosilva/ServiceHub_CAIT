package com.example.servicehub.dto;

import java.time.LocalDateTime;

public record StatusHistoryResponse(
		Long id,
		Long requestId,
		String oldStatus,
		String newStatus,
		Long changedBy,
		String note,
		LocalDateTime changedAt) {
}
