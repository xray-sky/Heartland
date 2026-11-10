// originally cribbed from -
// https://github.com/apache/commons-imaging/blob/master/src/test/java/org/apache/commons/imaging/examples/MetadataExample.java

package edu.uw.heartland;

import edu.uw.Heartland;
import edu.uw.heartland.db.NoRecordException;
import java.io.ByteArrayOutputStream;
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
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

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
   * Strip EXIF metadata and save the photo locally or to S3,
   * depending on application configuration.
   *
   * @param filename Local filename or S3 object key.
   * @return Stored photo reference.
   * @throws ImagingException if EXIF processing fails.
   * @throws IOException if saving fails.
   */
  public String save(final String filename) throws ImagingException, IOException {
    Config config = Heartland.config();

    // Strip EXIF metadata
    ByteArrayOutputStream out = new ByteArrayOutputStream();
    ExifRewriter exifRewriter = new ExifRewriter();
    exifRewriter.removeExifMetadata(img, out);

    byte[] imageData = out.toByteArray();

    if (config.localObjStore()) {
      // Local storage
      try (OutputStream fileOut = new FileOutputStream(filename)) {
        fileOut.write(imageData);
      }
    } else {
      // S3 storage
      PutObjectRequest request = PutObjectRequest.builder()
          .bucket(config.s3Bucket())
          // necessary to preserve current convention for local storage
          .key(filename.replaceFirst("^\\./", ""))
          .contentType("image/jpeg")
          .build();

      try (S3Client s3 = S3Client.builder()
          .region(Region.US_EAST_2)
          .build()) {

        s3.putObject(request, RequestBody.fromBytes(imageData));

      } catch (SdkException e) {
        throw new IOException("Failed to upload photo to S3", e);
      }
    }

    return filename;
  }
}
