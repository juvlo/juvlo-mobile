import {StyleSheet} from 'react-native';
import {colors, fonts, fontSizes, spacing, radii} from '../../theme';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    paddingBottom: spacing.tabBar,
  },

  /* Hero */
  hero: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  avatar: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.border,
    marginBottom: 12,
  },
  avatarText: {
    fontFamily: fonts.serif,
    fontSize: 34,
    color: colors.white,
  },
  name: {
    fontFamily: fonts.serif,
    fontSize: 26,
    color: colors.accentDark,
  },
  handle: {
    fontSize: fontSizes.md,
    color: colors.muted,
    marginTop: 2,
  },

  /* Stats grid */
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xl,
    gap: 9,
    marginBottom: spacing.lg,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingVertical: 13,
    alignItems: 'center',
  },
  statBoxAccent: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  statNumber: {
    fontFamily: fonts.serif,
    fontSize: 28,
    color: colors.accent,
  },
  statLabel: {
    fontSize: 10,
    color: colors.muted,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },

  /* Divider */
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },

  /* Sections */
  section: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 9,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },

  /* Recent game row */
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.bg2,
  },
  recentItemLast: {
    borderBottomWidth: 0,
  },
  recentEmoji: {
    fontSize: 22,
    width: 32,
    textAlign: 'center',
  },
  recentInfo: {
    flex: 1,
  },
  recentGame: {
    fontWeight: '600',
    fontSize: 14,
    color: colors.text,
  },
  recentMeta: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 1,
  },
  resultWin: {
    backgroundColor: colors.accentLight,
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  resultLoss: {
    backgroundColor: colors.redLight,
    color: colors.red,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },

  /* Sign out */
  signOutBtn: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingVertical: 15,
    alignItems: 'center',
  },
  signOutText: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.body,
    fontWeight: '700',
    color: colors.red,
  },
});
