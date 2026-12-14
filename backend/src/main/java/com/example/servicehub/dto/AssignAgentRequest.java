package com.example.servicehub.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AssignAgentRequest(@NotNull @Positive Long agentId) {
}
