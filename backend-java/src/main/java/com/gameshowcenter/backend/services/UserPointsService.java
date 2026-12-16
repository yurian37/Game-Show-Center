package com.gameshowcenter.backend.services;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

/**
 * Lightweight persistent user & points database backed by a local JSON file (zero external paid DB).
 * Supports passwordless username login: creates new users with 0 points or restores existing points.
 */
@Service
public class UserPointsService {

    private static final Logger log = LoggerFactory.getLogger(UserPointsService.class);
    private static final Pattern VALID_USERNAME = Pattern.compile("^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ ._\\-]{2,32}$");

    private final ObjectMapper mapper = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);
    private final Map<String, UserRecord> users = new ConcurrentHashMap<>();
    private final Object writeLock = new Object();

    @Value("${users.db.path:data/users_db.json}")
    private String dbPath;

    public static class UserRecord {
        public String username;
        public String displayName;
        public int points;
        public long createdAt;
        public long lastLoginAt;

        public UserRecord() {}

        public UserRecord(String username, String displayName, int points, long createdAt, long lastLoginAt) {
            this.username = username;
            this.displayName = displayName;
            this.points = points;
            this.createdAt = createdAt;
            this.lastLoginAt = lastLoginAt;
        }
    }

    public record LoginResult(UserRecord user, boolean isNewUser) {}
    public record AwardResult(UserRecord user, boolean awarded, int delta) {}

    @PostConstruct
    public void loadDatabase() {
        File dbFile = resolveDbFile();
        if (!dbFile.exists() || dbFile.length() == 0) {
            log.info("Initializing new basic user points database at {}", dbFile.getAbsolutePath());
            return;
        }
        try {
            Map<String, UserRecord> loaded = mapper.readValue(dbFile, new TypeReference<>() {});
            if (loaded != null) {
                users.clear();
                loaded.forEach((k, v) -> {
                    if (k != null && v != null) {
                        users.put(k.toLowerCase(Locale.ROOT), v);
                    }
                });
                log.info("Loaded {} users from {}", users.size(), dbFile.getAbsolutePath());
            }
        } catch (Exception e) {
            log.warn("Could not read user database {}: {}", dbFile.getAbsolutePath(), e.getMessage());
        }
    }

    public String validateAndNormalizeDisplayName(String rawUsername) {
        if (rawUsername == null) {
            throw new IllegalArgumentException("Username is required.");
        }
        String trimmed = rawUsername.trim().replaceAll("\\s+", " ");
        if (trimmed.length() < 2 || trimmed.length() > 32) {
            throw new IllegalArgumentException("Username must be between 2 and 32 characters.");
        }
        if (!VALID_USERNAME.matcher(trimmed).matches()) {
            throw new IllegalArgumentException("Username contains invalid characters.");
        }
        return trimmed;
    }

    public LoginResult loginOrCreate(String rawUsername) {
        String displayName = validateAndNormalizeDisplayName(rawUsername);
        String key = displayName.toLowerCase(Locale.ROOT);
        long now = System.currentTimeMillis();

        synchronized (writeLock) {
            UserRecord existing = users.get(key);
            if (existing != null) {
                existing.lastLoginAt = now;
                persistLocked();
                return new LoginResult(copyOf(existing), false);
            }

            UserRecord created = new UserRecord(key, displayName, 0, now, now);
            users.put(key, created);
            persistLocked();
            return new LoginResult(copyOf(created), true);
        }
    }

    public Optional<UserRecord> findUser(String rawUsername) {
        if (rawUsername == null || rawUsername.isBlank()) return Optional.empty();
        String key = rawUsername.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
        UserRecord rec = users.get(key);
        return rec != null ? Optional.of(copyOf(rec)) : Optional.empty();
    }

    public AwardResult awardPoints(String rawUsername, int delta, int maxCap) {
        String displayName = validateAndNormalizeDisplayName(rawUsername);
        String key = displayName.toLowerCase(Locale.ROOT);
        int safeCap = Math.max(0, Math.min(10000, maxCap));
        int safeDelta = Math.max(0, Math.min(50, delta));

        synchronized (writeLock) {
            UserRecord rec = users.get(key);
            if (rec == null) {
                long now = System.currentTimeMillis();
                rec = new UserRecord(key, displayName, 0, now, now);
                users.put(key, rec);
            }
            int prev = Math.max(0, Math.min(safeCap, rec.points));
            int next = Math.min(safeCap, prev + safeDelta);
            int appliedDelta = next - prev;
            rec.points = next;
            rec.lastLoginAt = System.currentTimeMillis();
            if (appliedDelta > 0) {
                persistLocked();
            }
            return new AwardResult(copyOf(rec), appliedDelta > 0, appliedDelta);
        }
    }

    private UserRecord copyOf(UserRecord r) {
        return new UserRecord(r.username, r.displayName, r.points, r.createdAt, r.lastLoginAt);
    }

    private File resolveDbFile() {
        String path = (dbPath == null || dbPath.isBlank()) ? "data/users_db.json" : dbPath.trim();
        return new File(path).getAbsoluteFile();
    }

    private void persistLocked() {
        File dbFile = resolveDbFile();
        try {
            File parent = dbFile.getParentFile();
            if (parent != null && !parent.exists()) {
                parent.mkdirs();
            }
            File tmp = new File(dbFile.getAbsolutePath() + ".tmp");
            mapper.writeValue(tmp, new TreeMap<>(users));
            Files.move(tmp.toPath(), dbFile.toPath(), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } catch (IOException atomicEx) {
            try {
                mapper.writeValue(dbFile, new TreeMap<>(users));
            } catch (IOException ex) {
                log.error("Failed to persist user database {}: {}", dbFile.getAbsolutePath(), ex.getMessage());
            }
        }
    }
}
