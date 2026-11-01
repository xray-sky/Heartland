/**
 * Integration tests for Heartland Config class
 */

package edu.uw.heartland;

import edu.uw.heartland.*;
import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.*;
import java.util.*;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class ConfigTest {
  private static final String QA_CONFIGFILE = "Heartland_qa_junit.conf";
  private static final String QA_DB_INSTANCE = "Heartland_qa_junit.db";
  private static final String QA_DB_URI = "jdbc:sqlite:" + QA_DB_INSTANCE;
  private static final Integer QA_LISTEN_PORT = 31063;

  public static void dbReset() throws IOException, InterruptedException {
    destroyTestDb();
    createTestDb();
  }

  @BeforeAll
  public static void initEnv() throws IOException, InterruptedException {
    if (!cfgExists()) {
      createTestConfigFile();
    }
    if (!dbExists()) {
      createTestDb();
    }
    edu.uw.Heartland.config().read(QA_CONFIGFILE);
  }

  @AfterAll
  public static void cleanup() {
    destroyTestConfigFile();
    destroyTestDb();
  }

  @Test
  @Order(100)
  @DisplayName("Default Config")
  public void dflt() throws SQLException {
    Config c = new Config();

    // Default config should have some TCP port defined

    assertFalse(c.port().equals(null),
        "Default TCP listen port should not be null");

    // Default config should allow some kind of database i/o
    // REVIEW: there might be instrumental assumptions buried
    //     in this test, which specifically tie it to the current
    //     default value of SQLite.
    //
    // IF YOU ARE USING THE DEFAULT DATABASE this test will modify
    // it. We will attempt to do something fully independent of anything
    // that could affect app data, and make no assumptions about what is
    // or isn't already present there. This isn't a great arrangement.
    // We can probably live with it, temporarily.

    Connection dbcon = c.db().connect();
    String createStr = "CREATE TABLE heartland_test_junit (id INTEGER PRIMARY KEY)";
    String insertStr = "INSERT INTO heartland_test_junit DEFAULT VALUES";
    String dropStr = "DROP TABLE heartland_test_junit";

    try {
      PreparedStatement cs = dbcon.prepareStatement(createStr);
      cs.executeUpdate();
    } catch (SQLException e) {
      // ignore - could have failed to drop on previous test run
      // if there's a bigger problem, we'll catch it on insert
    }

    PreparedStatement is = dbcon.prepareStatement(insertStr);
    assertDoesNotThrow(() -> {
          assertTrue(is.executeUpdate() == 1,
              "No default database function.");
        }, "Unexpected exception on row insertion.");

    // clean up
    PreparedStatement ds = dbcon.prepareStatement(dropStr);
    assertDoesNotThrow(() -> {
          ds.executeUpdate();
        }, "Failed to drop test table and close connection, for some reason?");

    dbcon.close();
  }

  private static Boolean cfgExists() {
    return Files.isReadable(Path.of(QA_CONFIGFILE));
  }

  private static Boolean dbExists() {
    return Files.isReadable(Path.of(QA_DB_INSTANCE));
  }

  private static void createTestConfigFile() throws IOException {
    Path cfgFile = Path.of(QA_CONFIGFILE);
    String cfgText = "DB_URI=" + QA_DB_URI + "\n"
        + "LISTEN_PORT=" + QA_LISTEN_PORT + "\n";
    Files.writeString(cfgFile, cfgText);
  }

  private static void destroyTestConfigFile() {
    File dbf = new File(QA_CONFIGFILE);
    dbf.delete();
  }

  private static void createTestDb() throws IOException, InterruptedException {
    String[] cmd = {"sqlite3", QA_DB_INSTANCE, "-cmd", ".read ../build/data/schema.sql", ""};
    Process p = Runtime.getRuntime().exec(cmd);
    int rc = p.waitFor();
  }

  private static void destroyTestDb() {
    File dbf = new File(QA_DB_INSTANCE);
    dbf.delete();
  }
}
