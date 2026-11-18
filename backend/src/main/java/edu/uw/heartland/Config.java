/*
 * TODO/REVIEW
 *
 *  TODO: sqlite needs foreign key constraints enabled _at every connection_??
 *          https://stackoverflow.com/questions/9774923/how-do-you-enforce-foreign-key-constraints-in-sqlite-through-java
 *  TODO: local photo storage - create storage directory/ies if missing
 */

package edu.uw.heartland;

import edu.uw.heartland.db.ConnectionManager;
import java.io.File;
import java.io.FileNotFoundException;
import java.util.AbstractMap.SimpleEntry;
import java.util.ArrayList;
import java.util.List;
import java.util.Map.Entry;
import java.util.Scanner;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Application configuration data.
 * very.
 */

public final class Config {
  private static final Logger logger = LoggerFactory.getLogger(Config.class);
  private static final Integer DEFAULT_PORT = 31062;
  private static final Integer DEFAULT_DB_PORT = 5432;
  private static final Integer DEFAULT_PHOTO_SIZE_LIMIT_MB = 15;
  private static final String DEFAULT_PHOTO_TMP_DIR = ".phototmp";
  private static final String DEFAULT_DBFILE = "Heartland.db";
  private static final String DEFAULT_RDS_DB_NAME = "heartland";
  private Integer photoSz = DEFAULT_PHOTO_SIZE_LIMIT_MB;
  private String photoTmp = DEFAULT_PHOTO_TMP_DIR;
  private Integer port = DEFAULT_PORT;
  private Integer dbPort = DEFAULT_DB_PORT;
  private String dbUri = "jdbc:sqlite:" + DEFAULT_DBFILE;
  private String awsRdsDbName = DEFAULT_RDS_DB_NAME;
  private String awsRdsHostname = "";
  private String awsS3Bucket = ""; // "heartland-photos";
  private String dbUser = "melonkuma";
  private String cfile;

  /**
   * Use all the default values.
   * amaze.
   */

  public Config() {
    logger.info("No config file - using default parameters.");
    reinit();
  }

  /**
   * Get the values from a config file.
   * stuff.
   */

  public Config(final String cfile) throws FileNotFoundException {
    read(cfile);
    reinit();
  }

  /**
   * Reads stored configuration information from a file.
   *
   * @param cfile Configuration file containing KEY=VALUE pairs, one per line.
   */

  public void read(final String cfile) throws FileNotFoundException {
    logger.info("Using {} for configuration.", cfile);

    // parse the config file
    List<Entry<String, String>> configlist = readConfig(cfile);
    for (Entry<String, String> p : configlist) {
      switch (p.getKey()) {
        case "AWS_RDS_HOSTNAME":
          awsRdsHostname = p.getValue();
          logger.debug("using AWS RDS host: {}", awsRdsHostname);
          break;
        case "AWS_RDS_DB_NAME":
          awsRdsDbName = p.getValue();
          logger.debug("using AWS RDS db name: {}", awsRdsDbName);
          break;
        case "AWS_S3_BUCKET":
          awsS3Bucket = p.getValue();
          logger.debug("using AWS S3 Bucket: {}", awsS3Bucket);
          break;
        case "DB_URI":
          dbUri = p.getValue();
          logger.debug("overriding database URI: {}", dbUri);
          break;
        case "LISTEN_PORT":
          port = Integer.parseInt(p.getValue());
          logger.debug("overriding listen port: {}", port);
          break;
        case "PHOTO_MAX_SIZE_MB":
          photoSz = Integer.parseInt(p.getValue());
          logger.debug("overriding max photo upload size: {}", photoSz);
          break;
        case "PHOTO_TMP_DIR":
          photoTmp = p.getValue();
          logger.debug("overriding max photo upload size: {}", photoTmp);
          break;
        default:
          logger.debug("ignoring unknown config item: {}", p.getKey());
          break;
      }
    }

    if (awsRdsHostname.isEmpty()) {
      initLocalDb();
    } else {
      initRemoteDb();
    }

    if (awsS3Bucket.isEmpty()) {
      initLocalPhotoStore();
    } else {
      initRemotePhotoStore();
    }

    logger.info("Database URI: {}", dbUri);
  }

  /**
   * Returns the configured S3 bucket name.
   *
   * @return S3 bucket name, or an empty string if local storage is enabled.
   */
  public String s3Bucket() {
    return awsS3Bucket;
  }

  /**
   * Name of the currently active config file. Returns null if
   *     no config file was provided (thus running with default config).
   */

  public String file() {
    return cfile;
  }

  /**
   * Maximum allowable photo upload size. In MB.
   */

  public Integer photoMaxSz() {
    return photoSz;
  }

  /**
   * Local directory for temporary storage of photo uploads.
   */

  public String photoTempDir() {
    return photoTmp;
  }

  /**
   * HTTP(S) TCP listen port.
   */

  public Integer port() {
    return port;
  }

  /**
   * Local photo storage flag.
   *
   * @return true if we are doing our own object store (and have the /photos
   *     endpoint enabled); false if we are using S3 or some other remote service.
   */

  public Boolean localObjStore() {
    if (awsS3Bucket.isEmpty()) {
      return true;
    }
    return false;
  }

  /**
   * JDBC ConnectionManager object for configured database.
   */

  public ConnectionManager db() {
    return new ConnectionManager(dbUri, dbPort, dbUser, awsRdsHostname);
  }

  // Parse the config file.
  // reads KEY=VALUE pairs from cfile; ignores comment lines (starting '#')
  //
  // allow File exceptions to cause process termination with abnormal
  // status.

  private List<Entry<String, String>> readConfig(final String in)
      throws FileNotFoundException {
    File cfile = new File(in);
    List<Entry<String, String>> config = new ArrayList<>();

    // pretty fragile but should cover us to get things moving.
    Scanner fileScanner = new Scanner(cfile);
    while (fileScanner.hasNextLine()) {
      String line = fileScanner.nextLine().trim();
      if (!line.isEmpty() && !line.startsWith("#")) {
        String[] keyval = line.split("=", 2);
        if (!keyval[1].isEmpty()) {
          config.add(new SimpleEntry<>(keyval[0], keyval[1]));
        }
      }
    }

    fileScanner.close();
    return config;
  }

  /**
   * Reads the environmental variables from Elastic Beanstalk when deployed,
   * instead of using conf or local variables.
   */

  public void readDeployedEnvironment() {

    String hostname = System.getenv("AWS_RDS_HOSTNAME");
    String username = System.getenv("DB_USER");
    String listenPort = System.getenv("LISTEN_PORT");
    final String s3Bucket = System.getenv("AWS_S3_BUCKET");

    if (hostname != null && !hostname.isBlank()) {
      awsRdsHostname = hostname;
    }

    if (username != null && !username.isBlank()) {
      dbUser = username;
    }
    if (listenPort != null && !listenPort.isBlank()) {
      port = Integer.parseInt(listenPort);
    }
    if (s3Bucket != null && !s3Bucket.isBlank()) {
      awsS3Bucket = s3Bucket;
    }

    reinit();

    logger.info("Database URI: {}", dbUri);
    logger.info("Listening on port: {}", port);
    logger.info("Photo storage: {}",
        localObjStore() ? "Local" : "S3");
  }

  private void reinit() {
    if (awsRdsHostname.isEmpty()) {
      initLocalDb();
    } else {
      initRemoteDb();
    }

    if (awsS3Bucket.isEmpty()) {
      initLocalPhotoStore();
    } else {
      initRemotePhotoStore();
    }
  }

  private void initLocalDb() {
    logger.debug("using local database.");
  }

  private void initLocalPhotoStore() {
    logger.debug("using local photo store.");
  }

  private void initRemoteDb() {
    dbUri = "jdbc:postgresql://" + awsRdsHostname + ":" + dbPort + "/" + awsRdsDbName;
    logger.debug("using remote PostgreSQL database: {}", dbUri);
  }

  private void initRemotePhotoStore() {
    if (awsS3Bucket.isBlank()) {
      throw new IllegalStateException("S3 bucket name is not configured.");
    }
    logger.info("Using remote S3 photo storage: {}", awsS3Bucket);
  }

}
