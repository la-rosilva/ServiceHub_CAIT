package com.example.servicehub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "categories")
public class Category {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Integer id;

	@Column(nullable = false, unique = true, length = 60)
	private String name;

	@Column(length = 200)
	private String description;

	@Column(name = "default_sla_hours", nullable = false)
	private int defaultSlaHours;

	@Column(name = "is_active", nullable = false)
	private boolean active;

	protected Category() {
	}

	public Integer getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public String getDescription() {
		return description;
	}

	public int getDefaultSlaHours() {
		return defaultSlaHours;
	}

	public boolean isActive() {
		return active;
	}
}
