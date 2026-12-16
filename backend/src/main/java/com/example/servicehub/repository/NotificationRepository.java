package com.example.servicehub.repository;

import java.util.List;

import com.example.servicehub.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
	List<Notification> findAllByUser_IdOrderByCreatedAtDesc(Long userId);
}
