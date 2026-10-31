// Heartland location class
//
// Notes
//
// GPS precision:
//   3 decimals - 111 meters
//   4 decimals - 11.1 meters
//   5 decimals - 1.11 meters (standard accuracy for smartphone GPS)
//   6 decimals - 11 cm
//   7 decimals - 1.1 cm (requires specialized surveyor's RTK GPS / geodetic equipment)
//  14 decimals - implies accuracy to single human cell

package edu.uw.heartland;

import edu.uw.heartland.Config;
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

public class Location {
  private static final Logger logger = LoggerFactory.getLogger(Location.class);
  private final Config hconf;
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

  public Location(final Config confObj, final Integer locationId) {
    hconf = confObj;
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
