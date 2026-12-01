import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { colors, fontSizes, fonts, fontWeights, spacing, userSettings } from '@/constants/theme';

const sections = [
  {
    title: 'Introduction',
    paragraphs: [
      'Heartland is a neighborhood discovery game for all ages, encouraging newcomers and longtime residents alike to go out, explore, and connect with interesting locations around them.',
      'Users are offered photos of nearby locations within reasonable walking distance of wherever they are, and challenged to find the actual place by going there and claiming the win. If you are within approximately 50 feet of the correct location, congratulations! If not, you are encouraged to keep looking.',
      'Users are also encouraged to submit their own interesting locations for others to find.',
      'Heartland may be enjoyed by casual and competitive users alike. Casual users will find exploration its own reward. Competitive users may track their progress up the leaderboards, which rank Heartland users according to an assortment of parameters.',
      'Note: This user guide contains forward looking statements. Some functions may not be fully implemented yet.',
    ],
  },
  {
    title: 'Logging in',
    paragraphs: [
      'When you first open the Heartland mobile app, you will be presented with a login screen. Enter your username and password, and touch the "log in" button.',
    ],
  },
  {
    title: 'Joining the Heartland Community',
    paragraphs: [
      'If you do not already have a username and password, you will need to sign up. Heartland collects no personal information apart from a username and password, and is free to join.',
      'Enter a username and password, and touch the "create account" button. The password must be at least 8 characters.',
      'If the account is created successfully, you will automatically be logged in.',
    ],
  },
  {
    title: 'Playing Heartland',
    paragraphs: [
      'There are four icons at the bottom of the screen. Select one to change the current display:',
    ],
    subsections: [
      {
        title: 'Discover',
        paragraphs: [
          'You are presented with a map view centered on your current location, with a circle showing the boundary within which nearby locations may be hunted for. Changing your location (physically moving around) changes the area included within the circle; the map stays centered on you. Touch the "open hunts" button to see the nearby locations available to search.',
          'Nearby locations available to find are presented in a "postcard" view which can be swiped through individually, or shuffled. Once you have identified a promising location which you would like to hunt for, touch the "start the hunt" button.',
        ],
      },
      {
        title: 'Hunting a location',
        paragraphs: [
          'Using clues from the photo and the provided map view, explore the nearby area. Once you think you have arrived at the correct spot, touch the "found it!" button. If your current location is within approximately 50 feet of the place the photo was taken, you win! The time it took you to find the location is recorded, and you may play again, searching for a different location.',
          'If you are not at the correct location, you may continue searching for however long you need. There is no penalty for incorrectly guessing.',
          'Once you have successfully found a location, it becomes a "trophy" and is not available to hunt again.',
        ],
      },
      {
        title: 'Abandoning a hunt',
        paragraphs: [
          'If you are unable to find the location, or wish to stop playing for any reason, touch the "abandon hunt" button. An abandoned hunt may be resumed later with no penalty.',
        ],
      },
      {
        title: 'Post',
        paragraphs: [
          'Heartland is player-supported. We rely on users to contribute interesting locations in their own neighborhoods, to provide locations for other Heartland users to hunt for. Posting locations is how this happens.',
          'Touch the camera shutter button to take a photo of the location you wish to submit. You will be shown a preview, and prompted to name the location, or retake the photo. A name is not mandatory, but if you do provide one try not to give the location away. Touch the "post spot" button once you are satisfied with the submission.',
          'Keep in mind that people will come looking for these locations; avoid posting locations on private property, or in places which require paid admission. Dangerous or other kinds of problematic locations are subject to moderation; if it becomes a pattern you may lose your posting privileges.',
          'You may not hunt for your own locations.',
        ],
      },
      {
        title: 'Ranks',
        paragraphs: [
          'See the top players in various categories such as spots found and spots posted, and where you rank in relation with other users.',
        ],
      },
      {
        title: 'Me',
        paragraphs: [
          'View your player profile information, change your username or password, log out, or report feedback.',
        ],
      },
    ],
  },
];

function GuideParagraphs({ paragraphs }: { paragraphs: string[] }) {
  return (
    <>
      {paragraphs.map((paragraph) => (
        <Text key={paragraph} style={styles.paragraph}>
          {paragraph}
        </Text>
      ))}
    </>
  );
}

export default function HowToPlayScreen() {
  return (
    <Screen background="creamDeep">
      <View style={styles.header}>
        <BackButton variant="chevron" style={styles.back} />
        <View style={styles.title}>
          <ScreenTitle title="How to play" accent centered />
        </View>
        <View style={styles.spacer} />
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>{section.title}</Text>
            <GuideParagraphs paragraphs={section.paragraphs} />
            {section.subsections?.map((subsection) => (
              <View key={subsection.title} style={styles.subsection}>
                <Text accessibilityRole="header" style={styles.subsectionTitle}>{subsection.title}</Text>
                <GuideParagraphs paragraphs={subsection.paragraphs} />
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  back: {
    marginLeft: userSettings.backInset,
    marginTop: spacing.md,
  },
  title: {
    flex: 1,
  },
  spacer: {
    width: userSettings.backSize + userSettings.backInset,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.maroonDark,
    fontFamily: fonts.heading,
    fontSize: fontSizes.section,
  },
  subsection: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  subsectionTitle: {
    color: colors.maroon,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.semibold,
  },
  paragraph: {
    color: colors.maroonDark,
    fontSize: fontSizes.body,
    lineHeight: 23,
  },
});
