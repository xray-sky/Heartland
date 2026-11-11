import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { colors, fontSizes, fontWeights, fonts, radii, shadows, spacing } from '@/constants/theme';
import { getLeaderboard, type LeaderboardEntry } from '@/lib/api';
import { getSession } from '@/lib/session';
import { huntPhoto } from '@/lib/huntPhoto';

type Board = 'explorers' | 'spots';

function LeaderboardRow({ leader, rank, board }: { leader: LeaderboardEntry; rank: number; board: Board }) {
  const scoreLabel = board === 'spots' ? 'likes' : 'spots found';
  const title = leader.key;
  const subtitle = board === 'spots' ? (leader.submitter == null ? 'posted hunt' : `posted by ${leader.submitter}`) : `${leader.value} spots found`;

  return (
    <View style={[styles.row, rank === 1 && styles.firstRow]}>
      <View style={styles.identity}>
        <Text style={styles.rank}>{rank}</Text>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{title.slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={styles.identityText}>
          <Text style={styles.username} numberOfLines={1}>{title}</Text>
          <Text style={styles.spotName} numberOfLines={1}>
            {subtitle}
          </Text>
          <View style={styles.squiggle} />
        </View>
      </View>
      <View style={styles.divider} />
      <View style={styles.stampColumn}>
        {board === 'spots' && (
          <View style={styles.stamp}>
            {leader.photoUri != null && (
              <Image source={huntPhoto(leader.photoUri)} resizeMode="cover" style={styles.stampImage} />
            )}
            <View style={styles.stampLabel} />
          </View>
        )}
        <View style={styles.scoreLine}>
          <Text style={styles.score}>{leader.value.toLocaleString()}</Text>
          <Text style={styles.scoreLabel}>{scoreLabel}</Text>
        </View>
    </View>
    </View>
  );
}

export default function RanksScreen() {
  const [hearted, setHearted] = useState<LeaderboardEntry[]>([]);
  const [hunters, setHunters] = useState<LeaderboardEntry[]>([]);
  const [board, setBoard] = useState<Board>('explorers');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const session = getSession();
    if (session == null) {
      setError('Log in to view the leaderboard.');
      setLoading(false);
      return;
    }

    let active = true;
    Promise.all([
      getLeaderboard(session, 'Most Hearted Locations', 5),
      getLeaderboard(session, 'Most Successful Hunters', 5),
    ])
      .then(([heartedLeaders, hunterLeaders]) => {
        if (!active) return;
        setHearted(heartedLeaders);
        setHunters(hunterLeaders);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : 'Could not load the leaderboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <Screen>
      <ScreenTitle title="Leaderboard" />
      {loading ? (
        <ActivityIndicator accessibilityLabel="Loading leaderboard" color={colors.maroon} style={styles.loading} />
      ) : error != null ? (
        <Text style={styles.status}>{error}</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.segmented}>
            {(['explorers', 'spots'] as const).map((option) => (
              <Pressable
                key={option}
                accessibilityRole="tab"
                accessibilityState={{ selected: board === option }}
                onPress={() => setBoard(option)}
                style={[styles.segment, board === option && styles.selectedSegment]}>
                <Text style={[styles.segmentText, board === option && styles.selectedSegmentText]}>
                  {option === 'explorers' ? 'Explorers' : 'Spots'}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.list}>
            {(board === 'spots' ? hearted : hunters).length === 0 ? (
              <Text style={styles.empty}>No entries yet.</Text>
            ) : (
              (board === 'spots' ? hearted : hunters).map((leader, index) => (
                <LeaderboardRow key={`${leader.key}-${index}`} leader={leader} rank={index + 1} board={board} />
              ))
            )}
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  loading: {
    marginTop: spacing.xl,
  },
  status: {
    marginTop: spacing.lg,
    fontSize: fontSizes.body,
    color: colors.muted,
  },
  segmented: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.sm,
    backgroundColor: colors.cream,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radii.xs,
  },
  selectedSegment: {
    backgroundColor: colors.maroon,
  },
  segmentText: {
    fontSize: fontSizes.small,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
  },
  selectedSegmentText: {
    color: colors.white,
  },
  list: {
    gap: spacing.sm,
  },
  row: {
    height: 108,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    backgroundColor: colors.cream,
  },
  firstRow: {
    backgroundColor: colors.maroonTint,
  },
  identity: {
    width: '59%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  rank: {
    width: 22,
    fontSize: fontSizes.postcardTitle,
    fontWeight: fontWeights.bold,
    color: colors.maroon,
  },
  avatar: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.creamDeep,
  },
  avatarText: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.body,
    color: colors.maroon,
  },
  identityText: {
    flex: 1,
    gap: 3,
  },
  username: {
    fontSize: fontSizes.subtitle,
    fontWeight: fontWeights.bold,
    color: colors.maroonDark,
  },
  spotName: {
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.medium,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.maroon,
  },
  squiggle: {
    width: '100%',
    height: 3,
    borderBottomWidth: 1,
    borderTopWidth: 1,
    borderColor: colors.line,
  },
  divider: {
    height: 84,
    width: 1,
    backgroundColor: colors.line,
  },
  stampColumn: {
    width: '41%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  stamp: {
    width: 72,
    height: 72,
    overflow: 'hidden',
    transform: [{ rotate: '-4deg' }],
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radii.xs,
    backgroundColor: colors.white,
    boxShadow: [shadows.postcard],
  },
  stampImage: {
    width: '100%',
    height: '100%',
  },
  stampLabel: {
    position: 'absolute',
    left: 3,
    right: 3,
    top: 3,
    height: 12,
    borderRadius: radii.hairline,
    backgroundColor: colors.white,
  },
  scoreLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  score: {
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
    color: colors.maroon,
  },
  scoreLabel: {
    fontSize: fontSizes.caption,
    color: colors.muted,
  },
  empty: {
    padding: spacing.md,
    fontSize: fontSizes.body,
    color: colors.muted,
  },
});
