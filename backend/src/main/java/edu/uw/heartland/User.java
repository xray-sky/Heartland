// Heartland user class

package edu.uw.heartland;

import edu.uw.heartland.Config;
import edu.uw.heartland.Location;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/**
 * Have a javadoc comment. We are only here to appease stylecheck.
 * Quality is job 4 for the moment. Actual comments to come.
 */

public class User {
  private static final Logger logger = LoggerFactory.getLogger(User.class);
  private final Config hconf;
  private Integer uid;
  private String name;
  private Location location;
  private Search searchData;
  private Boolean searching;
  private Boolean moderated;

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public static Boolean create(final String name, final String password) {
    // check availability
    // hash password
    // insert user
    return true;
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public static Integer authenticate(final Config confObj, final String name,
      final String password) {
    // query db
    // bcrypt match
    // generate randomized session id
    // insert session
    // return session id
    return 1;
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public User(final Config confObj, final Integer uid) {
    hconf = confObj;
    // query db
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public User(final Config confObj, final String name) {
    hconf = confObj;
    // query db
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public String name() {
    return name;
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public Boolean isModerated() {
    return moderated;
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public Boolean isSearching() {
    return searching;
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public Boolean moderate() {
    moderated = true;
    // update db
    return moderated;
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public Boolean unModerate() {
    moderated = false;
    // update db
    return moderated;
  }
}
