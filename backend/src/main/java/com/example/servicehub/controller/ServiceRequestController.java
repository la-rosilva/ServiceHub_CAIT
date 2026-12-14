package com.example.servicehub.controller;

import java.util.List;

import jakarta.validation.Valid;

import com.example.servicehub.dto.ChangeRequestStatusRequest;
import com.example.servicehub.dto.CreateServiceRequestRequest;
import com.example.servicehub.dto.ServiceRequestResponse;
import com.example.servicehub.security.AuthenticatedUser;
import com.example.servicehub.service.ServiceRequestService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/requests")
@SecurityRequirement(name = "bearerAuth")
public class ServiceRequestController {

	private final ServiceRequestService serviceRequestService;

	public ServiceRequestController(ServiceRequestService serviceRequestService) {
		this.serviceRequestService = serviceRequestService;
	}

	@GetMapping
	public List<ServiceRequestResponse> findAll(@AuthenticationPrincipal AuthenticatedUser user) {
		return serviceRequestService.findAll(user);
	}

	@GetMapping("/{id}")
	public ServiceRequestResponse findById(
			@PathVariable long id,
			@AuthenticationPrincipal AuthenticatedUser user) {
		return serviceRequestService.findById(id, user);
	}

	@PostMapping
	public ResponseEntity<ServiceRequestResponse> create(
			@Valid @RequestBody CreateServiceRequestRequest request,
			@AuthenticationPrincipal AuthenticatedUser user) {
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(serviceRequestService.create(request, user));
	}

	@PatchMapping("/{id}/status")
	public ServiceRequestResponse updateStatus(
			@PathVariable long id,
			@Valid @RequestBody ChangeRequestStatusRequest request,
			@AuthenticationPrincipal AuthenticatedUser user) {
		return serviceRequestService.updateStatus(id, request.status(), user);
	}
}
