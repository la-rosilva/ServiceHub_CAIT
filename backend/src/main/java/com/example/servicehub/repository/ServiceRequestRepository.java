package com.example.servicehub.repository;

import java.util.List;

import com.example.servicehub.entity.ServiceRequest;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServiceRequestRepository extends JpaRepository<ServiceRequest, Long> {

	List<ServiceRequest> findAllByRequester_Id(Long requesterId);

	List<ServiceRequest> findAllByAssignedAgent_Id(Long agentId);
}
