// Notes
//
// GPS precision:
//   unit (1.0) ~ 111.2262216907 km (based on mean circumference)
//   3 decimals - 111.226 meters
//   4 decimals - 11.1 meters
//   5 decimals - 1.11 meters (standard accuracy for smartphone GPS)
//   6 decimals - 11 cm
//   7 decimals - 1.1 cm (requires specialized surveyor's RTK GPS / geodetic equipment)
//  14 decimals - implies accuracy to single human cell

package edu.uw.heartland;

import edu.uw.Heartland;
import edu.uw.heartland.User;
import edu.uw.heartland.db.NoRecordException;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Represents one Location in the Heartland database. A location consists of its
 * GPS coordinates, a representative photo, some arbitrary name (needn't be unique
 * or even non-empty), the user id of the submitter, and a user ranking (hearts).
 *
 * <p>Locations may also be moderated, in which case they will not appear in the browsable
 * location search results returned by the /nearby endpoint.
 */

public class Location {
  private static final double EARTH_MEAN_RADIUS_METERS = 6371008.8;
  private static final double EARTH_MEAN_CIRCUMFERENCE_METERS = 40041439.80865;
  private static final double EARTH_MEAN_GPS_ARC_LENGTH_METERS = 111226.2216907; // 1 degree
  private static final Logger logger = LoggerFactory.getLogger(Location.class);
  private Integer id;
  private Integer hearts;
  private String name;
  private String photoUri;
  private double latitude;
  private double longitude;
  private String submitter;
  private Boolean moderated;

  /**
   * Insert a new Location into the database.
   *
   * @param name Some arbitrary label for the location. Need not be unique. May be empty.
   * @param latitude GPS latitude for this location.
   * @param longitude GPS longitude for this location.
   * @param uid numeric user id of the submitter.
   * @param uri URI from which the published photo may be downloaded.
   *     Might be absolute or relative.
   * @param moderated true if this location is under moderation
   *     (should be excluded from search results); false if no restrictions.
   * @throws SQLException on database fault.
   */

  public static Boolean create(final String name, final double latitude, final double longitude,
      final Integer uid, final String uri, final Boolean moderated) throws SQLException {

    Connection dbcon = Heartland.config().db().connect();
    String locInsert = "INSERT INTO Locations "
        + "(name, gps_lat, gps_long, photo_url, submitter, mod_flag, hearts) "
        + "VALUES (?, ?, ?, ?, ?, ?, 0)";

    try {
      PreparedStatement ps = dbcon.prepareStatement(locInsert);
      ps.setString(1, Objects.requireNonNullElse(name, ""));
      ps.setDouble(2, latitude);
      ps.setDouble(3, longitude);
      ps.setString(4, uri);
      ps.setInt(5, uid);
      ps.setBoolean(6, moderated);
      if (ps.executeUpdate() < 1) {
        logger.error("Failed to insert location '{}' {}/{} for some reason?",
            name, latitude, longitude);
        return false;
      }
    } catch (SQLException e) {
      logger.error("Error occurred when inserting location '{}' {}/{}: {}",
          name, latitude, longitude, e.getMessage(), e);
      return false;
    } finally {
      dbcon.close();
    }

    return true;
  }

  /**
   * Retrieve a user's top 5 most hearted locations, most hearted first.
   *
   * @param uid User's numeric id.
   * @return List of most hearted locations among those submitted by user.
   * @throws NoRecordException if there is no location with this id (should never happen).
   * @throws SQLException on database fault.
   */

  public static List<Location> topFiveMostHearted(final Integer uid)
      throws NoRecordException, SQLException {
    List<Location> top = new ArrayList<>();
    Connection dbcon = Heartland.config().db().connect();
    String locationQuery = "SELECT id FROM Locations WHERE submitter = ? "
        + "ORDER BY hearts DESC LIMIT 5";

    try {
      PreparedStatement ps = dbcon.prepareStatement(locationQuery);
      ps.setInt(1, uid);
      ResultSet locationResult = ps.executeQuery();

      if (locationResult.isBeforeFirst()) {
        while (locationResult.next()) {
          top.add(new Location(locationResult.getInt("id")));
        }
      }
    } finally {
      dbcon.close();
    }
    return top;
  }

  /**
   * Retrieve a user's total hearts.
   *
   * @param uid User's numeric id.
   * @return total hearts earned by all locations submitted by user.
   * @throws NoRecordException if there is no location with this id (should never happen).
   * @throws SQLException on database fault.
   */

  public static Integer userHearts(final Integer uid)
      throws NoRecordException, SQLException {
    Integer total = 0;
    Connection dbcon = Heartland.config().db().connect();
    String locationQuery = "SELECT SUM(hearts) AS total FROM Locations WHERE submitter = ?";

    try {
      PreparedStatement ps = dbcon.prepareStatement(locationQuery);
      ps.setInt(1, uid);
      ResultSet locationResult = ps.executeQuery();

      if (locationResult.isBeforeFirst()) {
        locationResult.next();
        total = locationResult.getInt("total");
      }
    } finally {
      dbcon.close();
    }
    return total;
  }

  /**
   * Construct a new Location object from location data in the database.
   *
   * @param id numeric id of the location (primary key).
   * @throws NoRecordException if there is no location with this id.
   * @throws SQLException on database fault.
   */

  public Location(final Integer id) throws NoRecordException, SQLException {
    Connection dbcon = Heartland.config().db().connect();
    String locQuery = "SELECT U.name AS submitter, L.id AS id, L.name AS name, "
        + "gps_lat, gps_long, photo_url, hearts, L.mod_flag AS mod_flag "
        + "FROM Locations AS L INNER JOIN Users AS U ON L.submitter = U.id "
        + "WHERE L.id = ?";

    try {
      PreparedStatement ps = dbcon.prepareStatement(locQuery);
      ps.setInt(1, id);
      ResultSet locResult = ps.executeQuery();

      // nothing - no such location
      if (!locResult.isBeforeFirst()) {
        logger.debug("Tried to retrieve non-existent location {}", id);
        throw new NoRecordException("No such location " + id);
      }

      locResult.next();
      this.id = id;
      this.name = locResult.getString("name");
      this.latitude = locResult.getDouble("gps_lat");
      this.longitude = locResult.getDouble("gps_long");
      this.photoUri = locResult.getString("photo_url");
      this.submitter = locResult.getString("submitter");
      this.moderated = locResult.getBoolean("mod_flag");
      this.hearts = locResult.getInt("hearts");
    } finally {
      dbcon.close();
    }
  }

  // these getters are getFoo() to appease the Jackson JSON serializer

  /**
   * This location's numeric ID.
   */

  public Integer getId() {
    return id;
  }

  /**
   * Name of this location (non-unique).
   */

  public String getName() {
    return name;
  }

  /**
   * URI of this location's photo.
   */

  public String getPhotoUri() {
    Config config = Heartland.config();
    if (config.localObjStore()) {
      return photoUri;
    }

    String key = photoUri.startsWith("./") ? photoUri.substring(2) : photoUri;
    return "https://" + config.s3Bucket()
        + ".s3.us-east-2.amazonaws.com/" + key;
  }

  /**
   * Number of times this location has been heart()ed.
   */

  public Integer getHearts() {
    return hearts;
  }

  /**
   * User ID of user who submitted this location.
   */

  public String getSubmitter() {
    return submitter;
  }

  /**
   * Add a heart to this location.
   *
   * @throws SQLException on database fault.
   */

  public void heart() throws SQLException {
    hearts += 1;
    update();
  }

  /**
   * Checks whether this location is within some radius of some GPS position.
   *
   * <p>TODO: BARELY ADEQUATE FOR BETA RELEASE ONLY (see notes below)
   *
   * @param latitude latitude component of GPS position
   * @param longitude longitude component of GPS position
   * @param r boundary radius around our location, in meters
   * @return true if position is within r meters of our location. false otherwise.
   */

  public Boolean within(final double latitude, final double longitude, final double r) {
    double deltaLat = this.latitude - latitude;
    double deltaLong = this.longitude - longitude;
    double delta = Math.sqrt((deltaLat * deltaLat) + (deltaLong * deltaLong));
    return delta * EARTH_MEAN_GPS_ARC_LENGTH_METERS <= r;
  }

  /**
   * From a given position, search within the given radius for all (non-moderated)
   * locations known to the system.
   *
   * <p>TODO: BARELY ADEQUATE FOR BETA RELEASE ONLY (see notes below)
   *
   * @param latitude latitude of search center
   * @param longitude longitude of search center
   * @param r radius within which to search, in meters
   * @return a List of Location objects within the search boundary.
   * @throws NoRecordException if somehow there is a non-existent Location returned.
   *     This should never, happen. Ever.
   * @throws SQLException on database fault.
   */

  public static List<Location> nearby(double latitude, double longitude, double r)
      throws NoRecordException, SQLException {
    Connection dbcon = Heartland.config().db().connect();
    String locQuery = "SELECT id, gps_lat, gps_long FROM Locations WHERE NOT mod_flag "
        + "AND gps_lat < ? AND gps_lat > ? AND gps_long < ? AND gps_long > ?";

    List<Location> nearby = new ArrayList<>();
    try {
      double[] boundaryBox = locQueryBounds(latitude, longitude, r);
      PreparedStatement ps = dbcon.prepareStatement(locQuery);
      ps.setDouble(1, boundaryBox[0]); // n hemi (+lat) n bound will be > lat
      ps.setDouble(2, boundaryBox[2]); // n hemi (+lat) s bound will be < lat
      ps.setDouble(3, boundaryBox[1]); // w hemi (-long) w bound will be < long
      ps.setDouble(4, boundaryBox[3]); // w hemi (-long) e bound will be > long

      ResultSet locResult = ps.executeQuery();
      logger.debug("executing {}", locResult.getStatement().toString());

      if (locResult.isBeforeFirst()) {
        while (locResult.next()) {
          nearby.add(new Location(locResult.getInt("id")));
        }
        logger.debug("found {} locations within {}m of {} / {}",
            nearby.size(), r, latitude, longitude);
      } else {
        logger.info("No locations found within {}m of {} / {}", r, latitude, longitude);
      }
    } finally {
      dbcon.close();
    }

    return locRadiusFilter(nearby, latitude, longitude, r);
  }

  // filter a list of box-bounded locations, down to a circle-bounded one
  // TODO: extremely faulty algorithm. barely adequate for beta release.

  private static List<Location> locRadiusFilter(final List<Location> in,
      final double latitude, final double longitude, final double r) {

    List<Location> out = new ArrayList<>(in.size());
    for (Location l : in) {
      if (l.within(latitude, longitude, r)) {
        out.add(l);
      }
    }
    return out;
  }

  // Get the corner GPS coordinates of a box with height and width 2r,
  // centered on this location, for feeding into a SQL query that will
  // find nearby locations. I suspect that doing it as a radius directly
  // will make the query very slow.
  //
  //   radius r in meters => [ west edge, east edge, north edge, south edge ]
  //
  // THIS ALGORITHM MAKES ALL THE TERRIBLE ASSUMPTIONS. It turns out that
  // doing this right is fantastically complicated. Some of the assumptions
  // are probably reasonable to keep long-term, since we don't have to be super
  // accurate or precise with any of this. For the requirements around the beta
  // release, TERRIBLE will sufice.
  //
  // These are probably ok to keep long-term:
  //   1. the Earth is spherical
  //
  // These are debatable; limitations for the beta make these reasonable assumptions
  // but afterward, we will almost certainly want to eliminate some or all
  //   1. at the one-mile scale, we can probably disregard the various error terms
  //      resulting from trying to pretend the surface of the earth is flat.
  //   2. same for around 40-50 degrees north latitude; distance subtended by
  //      degrees longitude are not constant but vary by latitude.
  //      (i.e. the errors will be huge near the poles)
  //
  // These are only acceptable for the beta:
  //   1. don't bother doing the right thing at the meridians, poles, or equator.
  //

  private static double[] locQueryBounds(double latitude, double longitude, double r) {
    double[] corners = {0, 0, 0, 0};
    //
    // 0.0001 degree latitude is ~11.1 meters
    // TEMPORARY: we are going to pretend that 0.0001 degree longitude
    //            is always ~11.1 meters, and doesn't change depending on latitude.
    double displacement = r / EARTH_MEAN_GPS_ARC_LENGTH_METERS;
    corners[0] = latitude + displacement;
    corners[1] = longitude + displacement;
    corners[2] = latitude - displacement;
    corners[3] = longitude - displacement;
    return corners;
  }

  // persist current object state to database
  // can't be used to change submitter, GPS position, or photo URI (we consider these invariant).

  private void update() throws SQLException {
    Connection dbcon = Heartland.config().db().connect();
    String locUpdate = "UPDATE Locations SET name = ?, hearts = ?, mod_flag = ? WHERE id = ?";

    try {
      PreparedStatement ps = dbcon.prepareStatement(locUpdate);
      ps.setString(1, name);
      ps.setInt(2, hearts);
      ps.setBoolean(3, moderated);
      ps.setInt(4, id);

      if (ps.executeUpdate() < 1) {
        throw new SQLException("Failed to update location id " + id);
      }
    } finally {
      dbcon.close();
    }
  }
}
