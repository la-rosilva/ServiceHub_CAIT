package com.example.servicehub.repository;

import java.util.List;

import com.example.servicehub.entity.AssignmentHistory;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AssignmentHistoryRepository extends JpaRepository<AssignmentHistory, Long> {
	List<AssignmentHistory> findAllByRequest_IdOrderByAssignedAtAsc(Long requestId);
}
