package com.example.demo.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.HexFormat;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.common.exception.AppException;
import com.example.demo.common.exception.ErrorCode;
import com.example.demo.common.utils.Utils;
import com.example.demo.dto.RefreshTokenDTO;
import com.example.demo.dto.TokenResult;
import com.example.demo.entity.RefreshToken;
import com.example.demo.entity.User;
import com.example.demo.repo.RefreshTokenRepository;
import com.example.demo.security.JwtService;

@Service
public class RefreshTokenService {
	@Value("${refresh-token-expiration-days}")
	private int expirationDay;
	private final RefreshTokenRepository refreshTokenRepo;
	private final JwtService jwtService;
		
	public RefreshTokenService(RefreshTokenRepository refreshTokenRepo, JwtService jwtService) {
		this.refreshTokenRepo = refreshTokenRepo;
		this.jwtService = jwtService;
	}
	
	@Transactional
	public RefreshTokenDTO createToken(User user) {
		refreshTokenRepo.deleteByUserId(user.getId());
		RefreshToken refreshToken = new RefreshToken();
		String rawToken = Utils.generateSecureRandomToken();
		refreshToken.setToken(hashToken(rawToken));
		refreshToken.setUser(user);
		refreshToken.setExpiryDate(LocalDateTime.now().plusDays(expirationDay));
		RefreshToken savedRefreshToken = refreshTokenRepo.save(refreshToken);
		
		return RefreshTokenDTO.builder().token(rawToken).expiryDate(savedRefreshToken.getExpiryDate()).build();
	}
	
	@Transactional(noRollbackFor = AppException.class)
	public TokenResult refresh(String refreshToken) {
		if (refreshToken == null || refreshToken.isBlank()) {
			throw new AppException(ErrorCode.INVALID_REFRESH_TOKEN);
		}
		String hashedToken = hashToken(refreshToken);
		RefreshToken oldRefreshToken = refreshTokenRepo.findByToken(hashedToken)
				.orElseThrow(() -> new AppException(ErrorCode.INVALID_REFRESH_TOKEN));
		if (oldRefreshToken.isExpired()) {
			refreshTokenRepo.delete(oldRefreshToken);
			throw new AppException(ErrorCode.REFRESH_TOKEN_EXPIRED);
		}
		User user = oldRefreshToken.getUser();
		String accessToken = jwtService.generateToken(user.getEmail());
		RefreshTokenDTO newRefreshToken = createToken(user);
		
		return TokenResult
				.builder()
				.accessToken(accessToken)
				.refreshToken(newRefreshToken.getToken())
				.refreshTokenExpiryDate(newRefreshToken.getExpiryDate())
				.build();
	}

	@Transactional
	public void revoke(String refreshToken) {
		if (refreshToken == null || refreshToken.isBlank()) {
			return;
		}
		refreshTokenRepo.findByToken(hashToken(refreshToken)).ifPresent(refreshTokenRepo::delete);
	}

	@Transactional
	public void revokeAllByUserId(Long userId) {
		refreshTokenRepo.deleteByUserId(userId);
	}
	
	private String hashToken(String token) {
	    try {
	        MessageDigest digest = MessageDigest.getInstance("SHA-256");
	        byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));
	        
	        return HexFormat.of().formatHex(hash);
	    } catch (NoSuchAlgorithmException e) {
	        throw new IllegalStateException("SHA-256 is not available", e);
	    }
	}
}
