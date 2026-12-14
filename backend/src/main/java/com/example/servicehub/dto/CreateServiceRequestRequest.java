package com.example.servicehub.dto;

import com.example.servicehub.entity.RequestPriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateServiceRequestRequest(
		@NotBlank @Size(max = 150) String title,
		@NotBlank String description,
		@NotNull Integer categoryId,
		RequestPriority priority) {
}
