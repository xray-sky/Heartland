package edu.uw.heartland.db;

/**
 * Heartland database duplicate record exception class.
 */

public class DuplicateRecordException extends Exception {

  /**
   * Duplicate record exception. Throw this when a Heartland
   * operation must fail due to the existence of some record
   * which already exists, e.g. when a user tries to create an
   * account using the same name of a previously existing user.
   *
   * @param errorMessage Explanatory message.
   */

  public DuplicateRecordException(String errorMessage) {
    super(errorMessage);
  }

  /**
   * Duplicate record exception. Throw this when a Heartland
   * operation must fail due to the existence of some record
   * which already exists, e.g. when a user tries to create an
   * account using the same name of a previously existing user.
   *
   * @param errorMessage Explanatory message.
   * @param err Upstream exception state.
   */

  public DuplicateRecordException(String errorMessage, Throwable err) {
    super(errorMessage, err);
  }

}