import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { ScreenTitle } from '@/components/ScreenTitle';
import { colors, fontSizes, fontWeights, fonts, radii, shadows, spacing } from '@/constants/theme';
import { huntDisplayName } from '@/data/mockHunts';
import { getHunterLeaderboard, getSpotLeaderboard, type HunterRanking, type Hunt } from '@/lib/api';
import { handleUnauthorized } from '@/lib/authRedirect';
import { getSession } from '@/lib/session';
import { huntPhoto } from '@/lib/huntPhoto';

type Board = 'explorers' | 'spots';

// One row of either board, ready to render.
type RowData = {
  key: string;
  title: string;
  subtitle: string;
  score: number;
  scoreLabel: string;
  // Spots board only; may be ''.
  photoUri?: string;
};

function hunterRow(hunter: HunterRanking): RowData {
  return {
    key: `hunter-${hunter.username}`,
    title: hunter.username,
    subtitle: `${hunter.score} spots found`,
    score: hunter.score,
    scoreLabel: 'spots found',
  };
}

function spotRow(spot: Hunt): RowData {
  return {
    key: `spot-${spot.id}`,
    title: huntDisplayName(spot),
    subtitle: `posted by ${spot.submitter}`,
    score: spot.hearts,
    scoreLabel: 'likes',
    photoUri: spot.photoUri,
  };
}

function LeaderboardRow({ row, rank, board }: { row: RowData; rank: number; board: Board }) {
  const { title, subtitle, scoreLabel, photoUri } = row;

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
            {photoUri != null && photoUri !== '' && (
              <Image testID="leaderboard-photo" source={huntPhoto(photoUri)} resizeMode="cover" style={styles.stampImage} />
            )}
            <View style={styles.stampLabel} />
          </View>
        )}
        <View style={styles.scoreLine}>
          <Text style={styles.score}>{row.score.toLocaleString()}</Text>
          <Text style={styles.scoreLabel}>{scoreLabel}</Text>
        </View>
    </View>
    </View>
  );
}

// Each board loads, fails and retries on its own.
type BoardState =
  | { status: 'loading' }
  | { status: 'ready'; rows: RowData[] }
  | { status: 'error'; message: string };

const BOARD_DEPTH = 5;

const EMPTY_MESSAGE: Record<Board, string> = {
  explorers: 'No explorers ranked yet.',
  spots: 'No spots ranked yet.',
};

const SIGNED_OUT_MESSAGE = 'Log in to view the leaderboard.';
const SIGNED_OUT: BoardState = { status: 'error', message: SIGNED_OUT_MESSAGE };

async function fetchBoard(board: Board): Promise<RowData[]> {
  const session = getSession();
  if (session == null) {
    throw new Error(SIGNED_OUT_MESSAGE);
  }
  return board === 'spots'
    ? (await getSpotLeaderboard(session, BOARD_DEPTH)).map(spotRow)
    : (await getHunterLeaderboard(session, BOARD_DEPTH)).map(hunterRow);
}

function settle(result: PromiseSettledResult<RowData[]>): BoardState {
  if (result.status === 'fulfilled') {
    return { status: 'ready', rows: result.value };
  }
  const cause: unknown = result.reason;
  return { status: 'error', message: cause instanceof Error ? cause.message : 'Could not load the leaderboard.' };
}

function BoardContent({ board, state, onRetry }: { board: Board; state: BoardState; onRetry: () => void }) {
  if (state.status === 'loading') {
    return <ActivityIndicator accessibilityLabel="Loading leaderboard" color={colors.maroon} style={styles.loading} />;
  }
  if (state.status === 'error') {
    return (
      <View role="alert" style={styles.errorBox}>
        <Text style={styles.status}>{state.message}</Text>
        <Button label="Retry" variant="secondary" onPress={onRetry} />
      </View>
    );
  }
  if (state.rows.length === 0) {
    return <Text style={styles.empty}>{EMPTY_MESSAGE[board]}</Text>;
  }
  return (
    <>
      {state.rows.map((row, index) => (
        <LeaderboardRow key={row.key} row={row} rank={index + 1} board={board} />
      ))}
    </>
  );
}

export default function RanksScreen() {
  const signedIn = getSession() != null;
  const [boards, setBoards] = useState<Record<Board, BoardState>>(() =>
    signedIn
      ? { explorers: { status: 'loading' }, spots: { status: 'loading' } }
      : { explorers: SIGNED_OUT, spots: SIGNED_OUT },
  );
  const [board, setBoard] = useState<Board>('explorers');
  // Cleared on unmount so late replies are dropped.
  const mounted = useRef(true);

  const apply = useCallback((which: Board, result: PromiseSettledResult<RowData[]>) => {
    if (!mounted.current) return;
    if (result.status === 'rejected' && handleUnauthorized(result.reason)) return;
    setBoards((current) => ({ ...current, [which]: settle(result) }));
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (signedIn) {
      void Promise.allSettled([fetchBoard('explorers'), fetchBoard('spots')]).then(([explorers, spots]) => {
        apply('explorers', explorers);
        apply('spots', spots);
      });
    }
    return () => {
      mounted.current = false;
    };
    // Loads once on mount; Retry reloads a single board.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const retry = useCallback(
    (which: Board) => {
      setBoards((current) => ({ ...current, [which]: { status: 'loading' } }));
      void Promise.allSettled([fetchBoard(which)]).then(([result]) => apply(which, result));
    },
    [apply],
  );

  return (
    <Screen>
      <ScreenTitle title="Leaderboard" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.segmented}>
            {(['explorers', 'spots'] as const).map((option) => (
              <PressableScale
                key={option}
                accessibilityRole="tab"
                accessibilityState={{ selected: board === option }}
                haptic={board === option ? 'none' : 'selection'}
                onPress={() => setBoard(option)}
                style={[styles.segment, board === option && styles.selectedSegment]}>
                <Text style={[styles.segmentText, board === option && styles.selectedSegmentText]}>
                  {option === 'explorers' ? 'Explorers' : 'Spots'}
                </Text>
              </PressableScale>
            ))}
          </View>
          <View style={styles.list}>
            <BoardContent board={board} state={boards[board]} onRetry={() => retry(board)} />
          </View>
      </ScrollView>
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
    fontSize: fontSizes.body,
    color: colors.muted,
    textAlign: 'center',
  },
  errorBox: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    backgroundColor: colors.cream,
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
