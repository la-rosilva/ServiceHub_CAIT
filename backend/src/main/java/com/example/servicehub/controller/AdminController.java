package com.example.servicehub.controller;

import java.util.List;

import com.example.servicehub.dto.AssignAgentRequest;
import com.example.servicehub.dto.ChangeAgentActiveRequest;
import com.example.servicehub.dto.CreateAgentRequest;
import com.example.servicehub.dto.ServiceRequestResponse;
import com.example.servicehub.dto.UserResponse;
import com.example.servicehub.security.AuthenticatedUser;
import com.example.servicehub.service.AgentService;
import com.example.servicehub.service.ServiceRequestService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@SecurityRequirement(name = "bearerAuth")
public class AdminController {

	private final AgentService agentService;
	private final ServiceRequestService serviceRequestService;

	public AdminController(AgentService agentService, ServiceRequestService serviceRequestService) {
		this.agentService = agentService;
		this.serviceRequestService = serviceRequestService;
	}

	@GetMapping("/agents")
	public List<UserResponse> findAll() {
		return agentService.findAll();
	}

	@PostMapping("/agents")
	public ResponseEntity<UserResponse> create(@Valid @RequestBody CreateAgentRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(agentService.create(request));
	}

	@PatchMapping("/agents/{id}/active")
	public UserResponse changeActive(
			@PathVariable long id,
			@Valid @RequestBody ChangeAgentActiveRequest request) {
		return agentService.changeActive(id, request.active());
	}

	@PatchMapping("/requests/{id}/assignment")
	public ServiceRequestResponse assignAgent(
			@PathVariable long id,
			@Valid @RequestBody AssignAgentRequest request,
			@AuthenticationPrincipal AuthenticatedUser admin) {
		return serviceRequestService.assignAgent(id, request.agentId(), admin);
	}
}
