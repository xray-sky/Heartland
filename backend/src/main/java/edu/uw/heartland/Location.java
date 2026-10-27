// Heartland location class

package edu.uw.heartland;

import edu.uw.heartland.Config;
import edu.uw.heartland.User;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

/**
 * Have a javadoc comment. We are only here to appease stylecheck.
 * Quality is job 4 for the moment. Actual comments to come.
 */

public class Location {
  private Integer locationId;
  private Integer hearts;
  private String name;
  private String photoUri;
  private double latitude;
  private double longitude;
  private User submitter;
  private Boolean moderated;

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public static Boolean create(final Config confObj, final Photo img, final User submitter) {
    // insert location
    return true;
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public Location(final Integer locationId) {
    // query db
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

  public Boolean like() {
    hearts += 1;
    // update db
    return true;
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public Boolean unLike() {
    hearts -= 1;
    // update db
    return true;
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public Integer hearts() {
    return hearts;
  }

  /**
   * Have a javadoc comment. We are only here to appease stylecheck.
   * Quality is job 4 for the moment. Actual comments to come.
   */

  public String submitter() {
    return submitter.name();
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
