package com.example.servicehub.dto;

import com.example.servicehub.entity.RequestStatus;
import jakarta.validation.constraints.NotNull;

public record ChangeRequestStatusRequest(@NotNull RequestStatus status) {
}
