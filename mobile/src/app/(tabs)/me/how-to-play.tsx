import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { colors, fontSizes, fonts, fontWeights, spacing, userSettings } from '@/constants/theme';

const sections = [
  {
    title: 'Welcome',
    paragraphs: [
      'Heartland is a neighborhood discovery game for all ages, encouraging newcomers and longtime residents alike to go out, explore, and connect with interesting locations around them.',
      'Pick a photo of a spot near you, walk there, and claim it when you are within about 50 feet. Then post your own favorite spots for others to find.',
    ],
  },
  {
    title: 'Logging in',
    paragraphs: [
      'Log in with your username and password. New here? Tap "New here? Sign up", choose a username and a password of at least 8 characters, and tap "Create Account". Heartland asks for nothing else.',
    ],
  },
  {
    title: 'Playing Heartland',
    paragraphs: ['Use the four tabs at the bottom of the screen: Discover, Post, Ranks and Me.'],
    subsections: [
      {
        title: 'Discover',
        paragraphs: [
          'Discover shows the area you are in and a deck of postcards: photos of spots within about a mile of you. Spots you have already found and spots you posted yourself are left out.',
          'Swipe a card either way to see the next one, tap "Previous card" to go back, or tap "Shuffle" to mix up the deck.',
          'When a spot looks promising, tap the top card or "Start the hunt".',
        ],
      },
      {
        title: 'Hunting a spot',
        paragraphs: [
          'The hunt screen shows the photo and a map with a one-mile circle around where you started. Explore, and when you think you are there, tap "Found it!".',
          'Within about 50 feet? You found it! Your time is saved, and you can heart the spot if you liked it. Not quite? Keep looking. There is no penalty for guessing.',
          'To stop, tap "Abandon Hunt". You can start that spot again later, and your time carries on from where you left off. If you start a new hunt while another is in progress, Heartland asks whether to resume the old one or abandon it.',
        ],
      },
      {
        title: 'Post',
        paragraphs: [
          'Take a photo of a spot you love, then give it a name (required, up to 32 characters). Make the name a hint, not the answer. Your phone adds the location, so post while you are standing at the spot. Tap "Post spot" when you are happy, or retake the photo.',
          'People will come looking, so please skip private property, places that charge admission, and anywhere unsafe.',
        ],
      },
      {
        title: 'Ranks',
        paragraphs: [
          'Two leaderboards: Explorers ranks players by how many spots they have found, and Spots ranks spots by how many hearts they have.',
        ],
      },
      {
        title: 'Me',
        paragraphs: [
          'Your stamp book: Your Spots shows the spots you posted and their hearts, and Your Finds shows the spots you found and how long each took.',
          'Tap the gear to open Settings, where you can log out or read this guide. Changing your username or password and sending feedback are not available yet.',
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
