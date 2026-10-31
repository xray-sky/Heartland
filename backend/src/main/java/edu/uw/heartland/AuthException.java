package edu.uw.heartland;

/**
 * Heartland user authentication exception class.
 */

public class AuthException extends Exception {

  /**
   * User authentication exception. Throw this when a Heartland
   * user fails to authenticate.
   *
   * @param errorMessage Explanatory message.
   */

  public AuthException(String errorMessage) {
    super(errorMessage);
  }

  /**
   * User authentication exception. Throw this when a Heartland
   * user fails to authenticate.
   *
   * @param errorMessage Explanatory message.
   * @param err Upstream exception state.
   */

  public AuthException(String errorMessage, Throwable err) {
    super(errorMessage, err);
  }

}