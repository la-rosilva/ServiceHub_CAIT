package com.example.servicehub.repository;

import java.util.List;

import com.example.servicehub.entity.StatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StatusHistoryRepository extends JpaRepository<StatusHistory, Long> {
	List<StatusHistory> findAllByRequest_IdOrderByChangedAtAsc(Long requestId);
}
