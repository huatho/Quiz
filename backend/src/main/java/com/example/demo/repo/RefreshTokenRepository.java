package com.example.demo.repo;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import com.example.demo.entity.RefreshToken;

import jakarta.persistence.LockModeType;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {
	void deleteByUserId(Long userId);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	Optional<RefreshToken> findByToken(String token);
} 
