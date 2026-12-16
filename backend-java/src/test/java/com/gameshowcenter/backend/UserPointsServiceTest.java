package com.gameshowcenter.backend;

import com.gameshowcenter.backend.services.UserPointsService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class UserPointsServiceTest {

    @Test
    void passwordlessLoginCreatesPersistsAndAwardsPoints(@TempDir Path tempDir) {
        Path dbFile = tempDir.resolve("users_db.json");

        UserPointsService svc1 = new UserPointsService();
        ReflectionTestUtils.setField(svc1, "dbPath", dbFile.toString());
        svc1.loadDatabase();

        // 1. First login creates user with 0 points
        UserPointsService.LoginResult login1 = svc1.loginOrCreate("TeacherAna");
        assertTrue(login1.isNewUser());
        assertEquals("teacherana", login1.user().username);
        assertEquals("TeacherAna", login1.user().displayName);
        assertEquals(0, login1.user().points);

        // 2. Award +15 points
        UserPointsService.AwardResult award = svc1.awardPoints("teacherana", 15, 200);
        assertTrue(award.awarded());
        assertEquals(15, award.user().points);

        // 3. Reload database in a fresh service instance (simulating server restart)
        UserPointsService svc2 = new UserPointsService();
        ReflectionTestUtils.setField(svc2, "dbPath", dbFile.toString());
        svc2.loadDatabase();

        UserPointsService.LoginResult login2 = svc2.loginOrCreate("TEACHERANA");
        assertFalse(login2.isNewUser());
        assertEquals(15, login2.user().points);

        // 4. Reject invalid short username
        assertThrows(IllegalArgumentException.class, () -> svc2.loginOrCreate("a"));
    }
}
