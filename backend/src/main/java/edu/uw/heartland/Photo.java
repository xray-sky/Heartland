// originally cribbed from -
// https://github.com/apache/commons-imaging/blob/master/src/test/java/org/apache/commons/imaging/examples/MetadataExample.java

package edu.uw.heartland;

import edu.uw.Heartland;
import edu.uw.heartland.db.NoRecordException;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.List;
import org.apache.commons.imaging.ImageFormats;
import org.apache.commons.imaging.Imaging;
import org.apache.commons.imaging.ImagingException;
import org.apache.commons.imaging.bytesource.ByteSource;
import org.apache.commons.imaging.common.ImageMetadata;
import org.apache.commons.imaging.common.ImageMetadata.ImageMetadataItem;
import org.apache.commons.imaging.common.RationalNumber;
import org.apache.commons.imaging.formats.jpeg.JpegImageMetadata;
import org.apache.commons.imaging.formats.jpeg.exif.ExifRewriter;
import org.apache.commons.imaging.formats.tiff.TiffField;
import org.apache.commons.imaging.formats.tiff.TiffImageMetadata;
import org.apache.commons.imaging.formats.tiff.constants.ExifTagConstants;
import org.apache.commons.imaging.formats.tiff.constants.GpsTagConstants;
import org.apache.commons.imaging.formats.tiff.constants.TiffTagConstants;
import org.apache.commons.imaging.formats.tiff.taginfos.TagInfo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Photo class for working with JPEG and EXIF (specifically, location data).
 */

public final class Photo {
  private static final Logger logger = LoggerFactory.getLogger(Photo.class);
  private final ByteSource img;
  private final ImageMetadata metadata;
  private final double latitude;
  private final double longitude;

  /**
   * Construct a new Photo object with raster data and EXIF GPS metadata.
   *
   * @param in InputStream containing image file data.
   * @throws NoRecordException if the image file data does not contain valid location info
   * @throws ImagingException on failure of the underlying Apache Commons Imaging framework.
   * @throws IOException on InputStream failure.
   */

  public Photo(final InputStream in)
      throws NoRecordException, ImagingException, IOException {
    img = ByteSource.inputStream(in, "upload");

    // get all metadata stored in EXIF format (ie. from JPEG or TIFF).
    metadata = Imaging.getMetadata(ByteSource.getInputStream(img, 0), "upload");

    if (!(metadata instanceof JpegImageMetadata)) {
      throw new NoRecordException("Image file contains missing or defective location info.");
    }

    final JpegImageMetadata jpegMetadata = (JpegImageMetadata) metadata;

    // simple interface to GPS data
    final TiffImageMetadata exifMetadata = jpegMetadata.getExif();
    if (exifMetadata == null) {
      throw new NoRecordException("Image file contains missing or defective location info.");
    }

    final TiffImageMetadata.GpsInfo gpsInfo = exifMetadata.getGpsInfo();
    if (gpsInfo == null) {
      throw new NoRecordException("Image file contains missing or defective location info.");
    }

    final String gpsDescription = gpsInfo.toString();
    final double longitude = gpsInfo.getLongitudeAsDegreesEast();
    final double latitude = gpsInfo.getLatitudeAsDegreesNorth();

    logger.info("GPS Description: {}", gpsDescription);
    logger.info("GPS Longitude (Degrees East): {}", longitude);
    logger.info("GPS Latitude (Degrees North): {}", latitude);

    this.latitude = latitude;
    this.longitude = longitude;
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

  /**
   * Strip all EXIF metadata and save this Photo as a file.
   *
   * <p>TODO: almost certainly, something different is needed for S3
   *
   * @param filename name of file to create. Will be clobbered if it exists.
   * @throws ImagingException on failure of the underlying Apache Commons Imaging framework.
   * @throws IOException on InputStream failure.
   */

  public void save(final String filename) throws ImagingException, IOException {
    OutputStream out = new FileOutputStream(new File(filename));
    ExifRewriter exifRewriter = new ExifRewriter();
    exifRewriter.removeExifMetadata(img, out);
    // Imaging.writeImage(Imaging.getBufferedImage(raster), os, out, ImageFormats.JPEG);
  }
}
