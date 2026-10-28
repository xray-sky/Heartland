package edu.uw;

import edu.uw.heartland.Config;
import edu.uw.heartland.Photo;
import edu.uw.heartland.User;
import io.javalin.Javalin;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import org.apache.commons.imaging.ImagingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Implements the Heartland API.
 */

final class Heartland {

  private static final String DEFAULT_CONFIGFILE = "./Heartland.conf";
  private static final Logger logger = LoggerFactory.getLogger(Heartland.class);

  // this class is not instantiable
  private Heartland() {}

  /**
   * Heartland application entry point.
   */

  public static void main(final String[] args)
      throws FileNotFoundException, IOException, SQLException, ImagingException {

    Config hconf;

    // We can accept a config filename as a command line argument.
    // If none given, the default is "Heartland.conf" in the current
    // directory. If that isn't found, use the default config.
    //
    // If a config file is given as an argument, and it is not found,
    // throws FileNotFoundException.

    if (args.length < 2) {
      try {
        hconf = new Config(DEFAULT_CONFIGFILE);
      } catch (FileNotFoundException e) {
        hconf = new Config();
      }
    } else {
      hconf = new Config(args[1]);
    }

    // Try to connect to the database and fetch the bootstrap session data

    Connection dbcon = hconf.db().connect();
    String sessionUser = "-";
    String sessionQuery = "SELECT * "
        + "FROM Sessions AS S JOIN Users AS U ON S.user_id = U.id "
        + "WHERE S.id = '**bootstrap**'";

    try {
      PreparedStatement ps = dbcon.prepareStatement(sessionQuery);
      ResultSet sessResults = ps.executeQuery();

      // did we get any rows?
      if (sessResults.isBeforeFirst()) {
        sessResults.next();
        sessionUser = sessResults.getString("name");
      }
    } catch (SQLException e) {
      logger.error("Error occurred when retrieving session data: {}",
          e.getMessage(), e);
    } finally {
      dbcon.close();
    }

    final String u = new String(sessionUser);
    logger.debug("have user {}", u);

    // instantiate a Photo object; see if we can get the EXIF GPS data from it

    Photo jpeg = new Photo(hconf, "../build/data/sample_images/a.jpeg");

    // start the API

    logger.info("Listening on port {}.", hconf.port());
    var app = Javalin.create(config -> {
      config.routes.get("/", ctx -> ctx.result("It works.\n"));
      config.routes.get("/gps", ctx -> ctx.result("GPS "
          + jpeg.latitude() + " lat., "
          + jpeg.longitude() + " long.\n"));
      config.routes.get("/sql", ctx -> ctx.result(u + "\n"));
    }).start(hconf.port());
  }
}
