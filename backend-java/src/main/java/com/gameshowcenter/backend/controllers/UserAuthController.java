package com.gameshowcenter.backend.controllers;

import com.gameshowcenter.backend.services.UserPointsService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

/**
 * Passwordless username login & points REST API for Game Show Center Online.
 */
@RestController
@RequestMapping("/api/users")
public class UserAuthController {

    private final UserPointsService userPointsService;

    public UserAuthController(UserPointsService userPointsService) {
        this.userPointsService = userPointsService;
    }

    public record LoginRequest(String username) {}
    public record AwardPointsRequest(Integer delta, Integer maxCap) {}

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody LoginRequest request) {
        try {
            UserPointsService.LoginResult result = userPointsService.loginOrCreate(request != null ? request.username() : null);
            UserPointsService.UserRecord user = result.user();
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("username", user.username);
            body.put("displayName", user.displayName);
            body.put("points", user.points);
            body.put("isNewUser", result.isNewUser());
            return ResponseEntity.ok(body);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }

    @GetMapping("/{username}")
    public ResponseEntity<Map<String, Object>> getUser(@PathVariable String username) {
        Optional<UserPointsService.UserRecord> opt = userPointsService.findUser(username);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }
        UserPointsService.UserRecord user = opt.get();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("username", user.username);
        body.put("displayName", user.displayName);
        body.put("points", user.points);
        return ResponseEntity.ok(body);
    }

    @PostMapping("/{username}/points")
    public ResponseEntity<Map<String, Object>> awardPoints(
            @PathVariable String username,
            @RequestBody(required = false) AwardPointsRequest request) {
        try {
            int delta = (request != null && request.delta() != null) ? request.delta() : 1;
            int maxCap = (request != null && request.maxCap() != null) ? request.maxCap() : 200;
            UserPointsService.AwardResult result = userPointsService.awardPoints(username, delta, maxCap);
            UserPointsService.UserRecord user = result.user();

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("username", user.username);
            body.put("displayName", user.displayName);
            body.put("points", user.points);
            body.put("awarded", result.awarded());
            body.put("delta", result.delta());
            return ResponseEntity.ok(body);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }
}
