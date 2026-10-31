// assumes Config & User classes already tested

import edu.uw.heartland.*;
import edu.uw.heartland.db.*;
import java.io.*;
import java.sql.*;
import java.util.*;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class SessionTest {
  private static final String QA_DB_INSTANCE = "Heartland_qa_junit.db";
  private static final String QA_DB_URI = "jdbc:sqlite:" + QA_DB_INSTANCE;
  private static final String testUser = "grapeape";
  private static final String testPass = "grapeape";
  private static final String invalidSessId = "shoe";

  @BeforeAll
  public static void dbSetup() throws IOException, InterruptedException {
    File dbf = new File(QA_DB_INSTANCE);
    dbf.delete();
    String[] cmd = {"sqlite3", QA_DB_INSTANCE, "-cmd", ".read ../build/data/schema.sql", ""};
    Process p = Runtime.getRuntime().exec(cmd);
    int rc = p.waitFor();
  }

  @AfterAll
  public static void dbDestroy() {
    File dbf = new File(QA_DB_INSTANCE);
    dbf.delete();
  }

  @Test
  @Order(300)
  @DisplayName("AuthException on session id non-exist")
  public void invalidSession() {
    Config cfg = new Config();
    cfg.setDbUri(QA_DB_URI);

    // the db is empty; no session records
    // any session id we look up should not be found, and throw AuthException

    assertThrows(AuthException.class, () -> {
          Session s = new Session(cfg, invalidSessId);
        }, "Expected AuthException on invalid session id.");
  }

  @Test
  @Order(310)
  @DisplayName("Session exists / correct after successful user auth")
  public void authSession()
      throws AuthException, DuplicateRecordException, NoRecordException, SQLException {
    Config cfg = new Config();
    cfg.setDbUri(QA_DB_URI);

    // create a user we can authenticate
    // session id was validated for non-null, non-empty in UserTest

    Boolean p = User.create(cfg, testUser, testPass);
    User ua = new User(cfg, testUser);
    String sessionId = User.authenticate(cfg, testUser, testPass);

    assertDoesNotThrow(() -> {
          // retrieve the session record, which should have been
          // created on successful User.authenticate().

          Session s = new Session(cfg, sessionId);

          // is the expected session
          assertTrue(s.id().equals(sessionId),
              "Retrieved session id does not match.");

          // is for the expected user
          assertTrue(s.uid() == ua.uid(),
              "Retrieved authenticated session, but session user does not match.");

          // is not expired
          assertTrue(s.valid(), "New session is already expired?");
        }, "Unexpected exception authenticating user.");
  }

}



