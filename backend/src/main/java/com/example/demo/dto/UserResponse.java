package com.example.demo.dto;

import com.example.demo.entity.Role;

import lombok.Data;

@Data
public class UserResponse {
	private String email;
	private String name;
	private String phoneNumber;
	private Role role;
}
