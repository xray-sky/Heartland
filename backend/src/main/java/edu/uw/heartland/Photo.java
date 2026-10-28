// experimenting with JPEGs and EXIF
//
// substantially cribbed from
// https://github.com/apache/commons-imaging/blob/master/src/test/java/org/apache/commons/imaging/examples/MetadataExample.java

package edu.uw.heartland;

import edu.uw.heartland.Config;
import java.io.File;
import java.io.IOException;
import java.util.List;
import org.apache.commons.imaging.Imaging;
import org.apache.commons.imaging.ImagingException;
import org.apache.commons.imaging.common.ImageMetadata;
import org.apache.commons.imaging.common.ImageMetadata.ImageMetadataItem;
import org.apache.commons.imaging.common.RationalNumber;
import org.apache.commons.imaging.formats.jpeg.JpegImageMetadata;
import org.apache.commons.imaging.formats.tiff.TiffField;
import org.apache.commons.imaging.formats.tiff.TiffImageMetadata;
import org.apache.commons.imaging.formats.tiff.constants.ExifTagConstants;
import org.apache.commons.imaging.formats.tiff.constants.GpsTagConstants;
import org.apache.commons.imaging.formats.tiff.constants.TiffTagConstants;
import org.apache.commons.imaging.formats.tiff.taginfos.TagInfo;

/**
 * Experimenting with JPEGs and EXIF.
 */

public final class Photo {
  private final Config hconf;
  private static final String INDENT = "    ";

  private double latitude;
  private double longitude;

  /**
   * Experimenting with JPEGs and EXIF.
   */

  public Photo(final Config confObj, final String in)
      throws ImagingException, IOException {

    hconf = confObj;

    // get all metadata stored in EXIF format (ie. from JPEG or TIFF).
    File jfile = new File(in);
    final ImageMetadata metadata = Imaging.getMetadata(jfile);

    if (metadata instanceof JpegImageMetadata) {
      final JpegImageMetadata jpegMetadata = (JpegImageMetadata) metadata;

      // Jpeg EXIF metadata is stored in a TIFF-based directory structure
      // and is identified with TIFF tags.
      // Here we look for the "x resolution" tag, but
      // we could just as easily search for any other tag.
      //
      // see the TiffConstants file for a list of TIFF tags.

      hconf.log().info("Photo: image file: {}", jfile.getPath());

      // print out various interesting EXIF tags.
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, TiffTagConstants.TIFF_TAG_XRESOLUTION));
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, TiffTagConstants.TIFF_TAG_DATE_TIME));
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, ExifTagConstants.EXIF_TAG_DATE_TIME_ORIGINAL));
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, ExifTagConstants.EXIF_TAG_DATE_TIME_DIGITIZED));
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, ExifTagConstants.EXIF_TAG_ISO));
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, ExifTagConstants.EXIF_TAG_SHUTTER_SPEED_VALUE));
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, ExifTagConstants.EXIF_TAG_APERTURE_VALUE));
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, ExifTagConstants.EXIF_TAG_BRIGHTNESS_VALUE));
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, GpsTagConstants.GPS_TAG_GPS_LATITUDE_REF));
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, GpsTagConstants.GPS_TAG_GPS_LATITUDE));
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, GpsTagConstants.GPS_TAG_GPS_LONGITUDE_REF));
      hconf.log().debug("Photo: {}", formatTagValue(jpegMetadata, GpsTagConstants.GPS_TAG_GPS_LONGITUDE));

      // simple interface to GPS data
      final TiffImageMetadata exifMetadata = jpegMetadata.getExif();
      if (exifMetadata != null) {
        final TiffImageMetadata.GpsInfo gpsInfo = exifMetadata.getGpsInfo();
        if (gpsInfo != null) {
          final String gpsDescription = gpsInfo.toString();
          final double longitude = gpsInfo.getLongitudeAsDegreesEast();
          final double latitude = gpsInfo.getLatitudeAsDegreesNorth();

          hconf.log().info("Photo: GPS Description: {}", gpsDescription);
          hconf.log().info("Photo: GPS Longitude (Degrees East): {}", longitude);
          hconf.log().info("Photo: GPS Latitude (Degrees North): {}", latitude);

          this.latitude = latitude;
          this.longitude = longitude;
        }
      }

      // more specific example of how to manually access GPS values
      final TiffField gpsLatitudeRefField =
          jpegMetadata.findExifValueWithExactMatch(GpsTagConstants.GPS_TAG_GPS_LATITUDE_REF);
      final TiffField gpsLatitudeField =
          jpegMetadata.findExifValueWithExactMatch(GpsTagConstants.GPS_TAG_GPS_LATITUDE);
      final TiffField gpsLongitudeRefField =
          jpegMetadata.findExifValueWithExactMatch(GpsTagConstants.GPS_TAG_GPS_LONGITUDE_REF);
      final TiffField gpsLongitudeField =
          jpegMetadata.findExifValueWithExactMatch(GpsTagConstants.GPS_TAG_GPS_LONGITUDE);
      if (gpsLatitudeRefField != null && gpsLatitudeField != null
          && gpsLongitudeRefField != null && gpsLongitudeField != null) {
        // all of these values are strings.
        final String gpsLatitudeRef =
            (String) gpsLatitudeRefField.getValue();
        final RationalNumber[] gpsLatitude =
            (RationalNumber[]) gpsLatitudeField.getValue();
        final String gpsLongitudeRef =
            (String) gpsLongitudeRefField.getValue();
        final RationalNumber[] gpsLongitude =
            (RationalNumber[]) gpsLongitudeField.getValue();

        final RationalNumber gpsLatitudeDegrees = gpsLatitude[0];
        final RationalNumber gpsLatitudeMinutes = gpsLatitude[1];
        final RationalNumber gpsLatitudeSeconds = gpsLatitude[2];

        final RationalNumber gpsLongitudeDegrees = gpsLongitude[0];
        final RationalNumber gpsLongitudeMinutes = gpsLongitude[1];
        final RationalNumber gpsLongitudeSeconds = gpsLongitude[2];

        // This will format the gps info like so:
        //
        // gpsLatitude: 8 degrees, 40 minutes, 42.2 seconds S
        // gpsLongitude: 115 degrees, 26 minutes, 21.8 seconds E

        hconf.log().info("Photo: GPS Latitude: "
              + gpsLatitudeDegrees.toDisplayString() + " degrees, "
              + gpsLatitudeMinutes.toDisplayString() + " minutes, "
              + gpsLatitudeSeconds.toDisplayString() + " seconds "
              + gpsLatitudeRef);
        hconf.log().info("Photo: GPS Longitude: "
              + gpsLongitudeDegrees.toDisplayString() + " degrees, "
              + gpsLongitudeMinutes.toDisplayString() + " minutes, "
              + gpsLongitudeSeconds.toDisplayString() + " seconds "
              + gpsLongitudeRef);

      }

      final List<ImageMetadataItem> items = jpegMetadata.getItems();
      for (final ImageMetadataItem item : items) {
        hconf.log().debug("Photo: item: {}", item);
      }
    }
  }

  /**
   * Watch out or I'll steal your latitude.
   */

  public double latitude() {
    return latitude;
  }

  /**
   * Don't cop a longitude with me.
   */

  public double longitude() {
    return longitude;
  }

  private static String formatTagValue(final JpegImageMetadata jpegMetadata, final TagInfo tagInfo) {
    final TiffField field = jpegMetadata.findExifValueWithExactMatch(tagInfo);
    if (field == null) {
      return tagInfo.name + ": Not Found.";
    } else {
      return tagInfo.name + ": " + field.getValueDescription();
    }
  }

  private static void printTagValue(final JpegImageMetadata jpegMetadata, final TagInfo tagInfo) {
    final TiffField field = jpegMetadata.findExifValueWithExactMatch(tagInfo);
    if (field == null) {
      System.out.println(tagInfo.name + ": Not Found.");
    } else {
      System.out.println(tagInfo.name + ": " + field.getValueDescription());
    }
  }
}
