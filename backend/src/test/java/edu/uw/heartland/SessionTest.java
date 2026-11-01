// assumes Config & User classes already tested

package edu.uw.heartland;

import edu.uw.heartland.*;
import edu.uw.heartland.db.*;
import java.io.*;
import java.sql.*;
import java.util.*;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class SessionTest {
  private static final String testUser = "grapeape";
  private static final String testPass = "grapeape";
  private static final String invalidSessId = "shoe";

  @BeforeAll
  public static void initEnv()
      throws FileNotFoundException, IOException, InterruptedException {
    ConfigTest.initEnv();
  }

  @AfterAll
  public static void cleanup() {
    ConfigTest.cleanup();
  }

  @Test
  @Order(300)
  @DisplayName("AuthException on session id non-exist")
  public void invalidSession() {

    // the db is empty; no session records
    // any session id we look up should not be found, and throw AuthException

    assertThrows(AuthException.class, () -> {
          Session s = new Session(invalidSessId);
        }, "Expected AuthException on invalid session id.");
  }

  @Test
  @Order(310)
  @DisplayName("Session exists / correct after successful user auth")
  public void authSession()
      throws AuthException, DuplicateRecordException, NoRecordException, SQLException {

    // create a user we can authenticate
    // session id was validated for non-null, non-empty in UserTest

    Boolean p = User.create(testUser, testPass);
    User ua = new User(testUser);
    String sessionId = User.authenticate(testUser, testPass);

    assertDoesNotThrow(() -> {
          // retrieve the session record, which should have been
          // created on successful User.authenticate().

          Session s = new Session(sessionId);

          // is the expected session
          assertTrue(s.id().equals(sessionId),
              "Retrieved session id does not match.");

          // is for the expected user
          assertTrue(s.uid() == ua.id(),
              "Retrieved authenticated session, but session user does not match.");

          // is not expired
          assertTrue(s.valid(), "New session is already expired?");
        }, "Unexpected exception authenticating user.");
  }

}
