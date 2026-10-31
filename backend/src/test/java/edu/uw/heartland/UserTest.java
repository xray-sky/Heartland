import edu.uw.heartland.*;
import edu.uw.heartland.db.*;
import java.io.*;
import java.sql.*;
import java.util.*;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class UserTest {
  private static final String QA_DB_INSTANCE = "Heartland_qa_junit.db";
  private static final String QA_DB_URI = "jdbc:sqlite:" + QA_DB_INSTANCE;
  private static final String testUser = "fhqwhgads";
  private static final String testPass = "studebaker";
  private static final String badPass = "pilemanager";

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
  @Order(210)
  @DisplayName("Non-existent user")
  public void userNotExist() {
    Config cfg = new Config();
    cfg.setDbUri(QA_DB_URI);

    // no users in db yet. no names, no ids.
    // should not be able to look one up by name

    assertThrows(NoRecordException.class, () -> {
          User ua = new User(cfg, testUser);
        }, "Expected NoRecordException retrieving nonexistent user by name.");

    // should not be able to look one up by id

    assertThrows(NoRecordException.class, () -> {
          User ua = new User(cfg, 1);
        }, "Expected NoRecordException retrieving nonexistent user by uid.");
  }

  @Test
  @Order(220)
  @DisplayName("New unique user creation")
  public void userCreation() {
    Config cfg = new Config();
    cfg.setDbUri(QA_DB_URI);

    // no users in db yet. no names, no ids.
    // we should be able to create a user with any name at all

    assertDoesNotThrow(() -> {
          Boolean p = User.create(cfg, testUser, testPass);
          assertTrue(p, "Failed to create new unique user.");
        }, "Unexpected exception creating new unique user.");
  }

  @Test
  @Order(230)
  @DisplayName("New duplicate user creation")
  public void userCreationDup() {
    Config cfg = new Config();
    cfg.setDbUri(QA_DB_URI);

    // we should have testUser now
    // ensure we can't create a duplicate.

    assertThrows(DuplicateRecordException.class, () -> {
          Boolean p = User.create(cfg, testUser, badPass);
        }, "Expected DuplicateRecordException creating duplicate user.");
  }

  @Test
  @Order(240)
  @DisplayName("User retrieval")
  public void userRetrieval() {
    Config cfg = new Config();
    cfg.setDbUri(QA_DB_URI);

    // we should have testUser now
    // make sure we can retrieve the record by name
    // verify the name on the record we retrieved is the expected one

    assertDoesNotThrow(() -> {
          User ua = new User(cfg, testUser);
          assertTrue(ua.name().equals(testUser),
              "Failed to retrieve new unique user by name.");
        }, "Unexpected exception retrieving new unique user by name.");

    // make sure we can retrieve the record by uid
    // verify the name on the record we retrieved is the expected one

    assertDoesNotThrow(() -> {
          User ua = new User(cfg, 1);
          assertTrue(ua.name().equals(testUser),
              "Failed to retrieve new unique user by uid.");
        }, "Unexpected exception retrieving new unique user by uid.");
  }

  @Test
  @Order(250)
  @DisplayName("User authentication")
  public void userAuth() {
    Config cfg = new Config();
    cfg.setDbUri(QA_DB_URI);

    // we should have testUser now
    // make sure we throw AuthException on an incorrect password.

    assertThrows(AuthException.class, () -> {
          String sessionid = User.authenticate(cfg, testUser, badPass);
        }, "Expected AuthException on authentication failure.");

    // make sure we can authenticate.
    // we'll validate the returned session id in SessionTest.

    assertDoesNotThrow(() -> {
          User ua = new User(cfg, testUser);
          String sessionid = User.authenticate(cfg, testUser, testPass);
          assertTrue(sessionid != null, "Got null session id from successful authentication.");
          assertFalse(sessionid.isEmpty(), "Got empty session id from successful authentication.");
        }, "Unexpected exception authenticating user.");
  }

}



