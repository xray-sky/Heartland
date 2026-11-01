package edu.uw.heartland;

import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.rds.RdsUtilities;

/** Generates IAM authentication tokens for Amazon RDS connections. */
public class RdsAuth {
  /** Generates a database authentication token for the given connection parameters. */
  public static String generateToken(String uri, int dbPort, String dbUser) {

    RdsUtilities utilities = RdsUtilities.builder()
        .region(Region.US_EAST_2)
        .credentialsProvider(DefaultCredentialsProvider.create())
        .build();

    return utilities.generateAuthenticationToken(builder -> builder
        .hostname(uri)
        .port(dbPort)
        .username(dbUser));
  }
}
