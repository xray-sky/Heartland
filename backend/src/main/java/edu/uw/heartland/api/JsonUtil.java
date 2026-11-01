package edu.uw.heartland.api;

import java.util.HashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JavaType;
import tools.jackson.databind.ObjectMapper;

/**
 * Container class for JSON handling routines used by the API.
 */

public final class JsonUtil {
  private static final Logger logger = LoggerFactory.getLogger(JsonUtil.class);

  // this class is not instantiable
  private JsonUtil() {}

  /**
   * JSONify an object.
   *
   * @param obj some object.
   * @return JSON.
   * @throws JacksonException on failure of the JSON conversion.
   */

  public static String makeJson(final Object obj) throws JacksonException {
    ObjectMapper mapper = new ObjectMapper();
    return mapper.writeValueAsString(obj);
  }

  /**
   * Instantiate an object from JSON.
   *
   * @param s JSON.
   * @return a set of Key/Value (String) pairs from JSON..
   * @throws JacksonException on failure of the JSON conversion.
   */

  public static Map<String, String> parseJson(final String s) throws JacksonException {
    ObjectMapper mapper = new ObjectMapper();
    // this awkward whatevermachine is to keep the linter from moaning about
    // the type erasure if we just pass HashMap.class directly to readValue()
    // (which _works_, but is "unsafe"/"unchecked")
    JavaType stringsMap =
        mapper.getTypeFactory().constructMapType(HashMap.class, String.class, String.class);
    return mapper.readValue(s, stringsMap);
  }

}
