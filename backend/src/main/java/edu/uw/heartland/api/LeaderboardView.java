package edu.uw.heartland.api;

import edu.uw.Heartland;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.AbstractMap.SimpleEntry;
import java.util.ArrayList;
import java.util.List;
import java.util.Map.Entry;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Container class for API routes - Leaderboard Views.
 */

public final class LeaderboardView {
  private static final Integer DEFAULT_LEADERBOARD_DEPTH = 10;
  private static final Logger logger = LoggerFactory.getLogger(LeaderboardView.class);

  // this class is not instantiable
  private LeaderboardView() {}

  /**
   * Leaderboard - users with greatest number of found locations.
   *
   * @param n depth of leaderboard
   * @return ordered (descending) List of pairs - username/found locations
   * @throws SQLException on database fault.
   */

  public static List<Entry<String, Integer>> mostSuccessfulHunters(Integer n)
      throws SQLException {
    List<Entry<String, Integer>> leaders = new ArrayList<>();
    Connection dbcon = Heartland.config().db().connect();
    String leaderQuery = "SELECT U.name AS name, COUNT(S.loc_id) AS total_found "
        + "FROM Searches AS S INNER JOIN Users AS U ON S.user_id = U.id "
        + "WHERE S.success_flag GROUP BY U.name ORDER BY total_found DESC LIMIT ?";

    try {
      PreparedStatement ps = dbcon.prepareStatement(leaderQuery);
      ps.setInt(1, Objects.requireNonNullElse(n, DEFAULT_LEADERBOARD_DEPTH));
      ResultSet leaderResult = ps.executeQuery();

      if (leaderResult.isBeforeFirst()) {
        while (leaderResult.next()) {
          leaders.add(new SimpleEntry<String, Integer>(leaderResult.getString("name"),
              leaderResult.getInt("total_found")));
        }
      }
    } finally {
      dbcon.close();
    }
    return leaders;
  }

  /**
   * Leaderboard - users with greatest total number of hearts across all
   * their submitted locations.
   *
   * @param n depth of leaderboard
   * @return ordered (descending) List of pairs - username/total hearts
   * @throws SQLException on database fault.
   */

  public static List<Entry<String, Integer>> mostHeartedUsers(Integer n)
      throws SQLException {
    List<Entry<String, Integer>> leaders = new ArrayList<>();
    Connection dbcon = Heartland.config().db().connect();
    String leaderQuery = "SELECT U.name AS name, SUM(L.hearts) AS total_hearts "
        + "FROM Locations AS L INNER JOIN Users AS U ON L.submitter = U.id "
        + "GROUP BY U.name ORDER BY total_hearts DESC LIMIT ?";

    try {
      PreparedStatement ps = dbcon.prepareStatement(leaderQuery);
      ps.setInt(1, Objects.requireNonNullElse(n, DEFAULT_LEADERBOARD_DEPTH));
      ResultSet leaderResult = ps.executeQuery();

      if (leaderResult.isBeforeFirst()) {
        while (leaderResult.next()) {
          leaders.add(new SimpleEntry<String, Integer>(leaderResult.getString("name"),
              leaderResult.getInt("total_hearts")));
        }
      }
    } finally {
      dbcon.close();
    }
    return leaders;
  }

}
