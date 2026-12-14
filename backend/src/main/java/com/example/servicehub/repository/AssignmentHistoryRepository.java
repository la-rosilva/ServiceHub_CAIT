package com.example.servicehub.repository;

import com.example.servicehub.entity.AssignmentHistory;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AssignmentHistoryRepository extends JpaRepository<AssignmentHistory, Long> {
}
