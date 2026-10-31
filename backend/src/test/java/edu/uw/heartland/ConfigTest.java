import edu.uw.heartland.*;
import java.sql.*;
import java.util.*;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class ConfigTest {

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

}
