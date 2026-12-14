package com.example.servicehub.dto;

public record CategoryResponse(
		Integer id,
		String name,
		String description,
		int defaultSlaHours,
		boolean active) {
}
