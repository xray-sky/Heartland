// Heartland search class

package edu.uw.heartland;

import edu.uw.heartland.Config;
import edu.uw.heartland.Location;
import edu.uw.heartland.User;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Have a javadoc comment. We are only here to appease stylecheck.
 * Quality is job 4 for the moment. Actual comments to come.
 */

public class Search {
  private static final Logger logger = LoggerFactory.getLogger(Search.class);
  private final Config hconf;
  private Location location;
  private User user;
  // tries
  // success
  // start
  // end
  // total

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public Search(final Config confObj, final String user, final Location location) {
    hconf = confObj;
    // query db
  }
}
