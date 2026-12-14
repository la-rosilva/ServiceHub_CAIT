package com.example.servicehub.dto;

import java.time.LocalDateTime;

import com.example.servicehub.entity.RequestPriority;
import com.example.servicehub.entity.RequestStatus;

public record ServiceRequestResponse(
		Long id,
		String referenceNumber,
		String title,
		String description,
		Integer categoryId,
		RequestPriority priority,
		RequestStatus status,
		Long requesterId,
		Long assignedAgentId,
		LocalDateTime dueAt,
		LocalDateTime resolvedAt,
		LocalDateTime closedAt,
		LocalDateTime createdAt,
		LocalDateTime updatedAt) {
}
