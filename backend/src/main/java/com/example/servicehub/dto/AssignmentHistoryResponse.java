package com.example.servicehub.dto;

import java.time.LocalDateTime;

public record AssignmentHistoryResponse(
		Long id,
		Long requestId,
		Long fromAgentId,
		Long toAgentId,
		Long assignedBy,
		LocalDateTime assignedAt) {
}
