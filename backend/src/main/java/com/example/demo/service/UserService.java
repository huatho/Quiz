package com.example.demo.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.common.exception.AppException;
import com.example.demo.common.exception.ErrorCode;
import com.example.demo.dto.UpdatePasswordRequest;
import com.example.demo.dto.UserResponse;
import com.example.demo.entity.User;
import com.example.demo.repo.UserRepository;

@Service
public class UserService {

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final RefreshTokenService refreshTokenService;

	public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder,
			RefreshTokenService refreshTokenService) {
		this.userRepository = userRepository;
		this.passwordEncoder = passwordEncoder;
		this.refreshTokenService = refreshTokenService;
	}

	@Transactional(readOnly = true)
	public UserResponse getUser(User user) {
		User repoUser = userRepository.findByEmailAndActiveTrue(user.getEmail())
				.orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND));
		UserResponse userResponse = new UserResponse();
		userResponse.setEmail(repoUser.getEmail());
		userResponse.setName(repoUser.getName());
		userResponse.setPhoneNumber(repoUser.getPhoneNumber());
		userResponse.setRole(repoUser.getRole());

		return userResponse;
	}

	@Transactional
	public void updatePassword(String email, UpdatePasswordRequest request) {
		User user = userRepository.findByEmail(email)
				.orElseThrow(() -> new AppException(ErrorCode.NOT_FOUND));

		if (!passwordEncoder.matches(request.getOldPassword(), user.getPassword())) {
			throw new AppException(ErrorCode.OLD_PASSWORD_INCORRECT);
		}

		if (!request.getNewPassword().equals(request.getConfirmPassword())) {
			throw new AppException(ErrorCode.PASSWORD_CONFIRMATION_MISMATCH);
		}

		if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
			throw new AppException(ErrorCode.PASSWORD_UNCHANGED);
		}

		user.setPassword(passwordEncoder.encode(request.getNewPassword()));
		userRepository.save(user);
		refreshTokenService.revokeAllByUserId(user.getId());
	}

}
