package com.example.servicehub.dto;

import jakarta.validation.constraints.NotNull;

public record ChangeAgentActiveRequest(@NotNull Boolean active) {
}
