import edu.uw.heartland.Config;
import java.util.*;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

public class ConfigTest {

    @Test
    @DisplayName("Default Config")
    public void dflt() {
        Config c = new Config();

        assertFalse(c.port().equals(null),
                "TCP port null");
    }

}
