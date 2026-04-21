import {StyleSheet, Dimensions} from 'react-native';
import {colors, fonts, fontSizes, spacing, radii} from '../../theme';

const SCREEN_HEIGHT = Dimensions.get('window').height;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.title,
    color: colors.accentDark,
  },
  subtitle: {
    color: colors.muted,
    fontSize: fontSizes.md,
    marginTop: 3,
  },
  scrollContent: {
    paddingBottom: spacing.huge,
  },

  /* ── Active Session Card ── */
  activeSection: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  activeSectionLabel: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  activeCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.accentLight,
    padding: spacing.lg,
  },
  activeCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  activeEmoji: {
    fontSize: 28,
    marginRight: spacing.md,
  },
  activeCardTitleWrap: {
    flex: 1,
  },
  activeCardTitle: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.xl,
    color: colors.accentDark,
  },
  activeCardType: {
    fontSize: fontSizes.md,
    color: colors.muted,
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  statusOpen: {
    backgroundColor: colors.accentLight,
  },
  statusInProgress: {
    backgroundColor: colors.amberLight,
  },
  statusText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statusTextOpen: {
    color: colors.accent,
  },
  statusTextInProgress: {
    color: colors.amber,
  },
  statusClosed: {
    backgroundColor: '#fee2e2',
  },
  statusTextClosed: {
    color: colors.red,
  },
  activeCardDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
    marginBottom: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  detailText: {
    fontSize: fontSizes.md,
    color: colors.text2,
  },
  participantsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexWrap: 'wrap',
  },
  participantChip: {
    backgroundColor: colors.bg2,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  participantChipText: {
    fontSize: fontSizes.sm,
    color: colors.text2,
    fontWeight: '500',
  },
  roleTag: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.white,
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.sm,
    overflow: 'hidden',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  /* ── End Game ── */
  endGameBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.red,
  },
  endGameBtnText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.white,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  closedHint: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  closedHintText: {
    fontSize: fontSizes.sm,
    color: colors.muted,
  },

  /* ── Start Game ── */
  startGameBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
  },
  startGameBtnText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.white,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  startGameHint: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  startGameHintText: {
    fontSize: fontSizes.sm,
    color: colors.muted,
  },

  /* ── Card Actions (Edit / Cancel) ── */
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  editBtnText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cancelSessionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.red,
  },
  cancelSessionBtnText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.red,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  /* ── Empty State ── */
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.huge,
  },
  emptyEmoji: {
    fontSize: 60,
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.xxl,
    color: colors.accentDark,
    marginBottom: spacing.xs,
  },
  emptySub: {
    fontSize: fontSizes.body,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.xxl,
  },
  hostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md + 2,
    borderRadius: radii.lg,
  },
  hostBtnText: {
    color: colors.white,
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },

  /* ── Modal / Sheet ── */
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  overlayPress: {
    flex: 1,
  },
  blur: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1.5,
    borderColor: colors.border,
    maxHeight: SCREEN_HEIGHT * 0.9,
    zIndex: 1,
  },
  sheetScroll: {
    paddingHorizontal: 22,
    paddingBottom: 48,
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 4,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border2,
  },
  sheetTitle: {
    fontFamily: fonts.serif,
    fontSize: 24,
    color: colors.accentDark,
    marginBottom: 3,
    marginTop: spacing.md,
  },
  sheetSub: {
    fontSize: fontSizes.md,
    color: colors.muted,
    marginBottom: spacing.xl,
  },

  /* ── Form Fields ── */
  inputGroup: {
    marginBottom: spacing.lg,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 7,
  },
  locationLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
  },
  useCurrentLocation: {
    fontSize: 12,
    color: colors.accent,
    fontWeight: '600',
  },
  locationError: {
    marginTop: 5,
    fontSize: 12,
    color: colors.red,
  },
  dropdownList: {
    marginTop: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.10,
    shadowRadius: 12,
    shadowOffset: {width: 0, height: 4},
  },
  dropdownRowContainer: {
    paddingVertical: 0,
    paddingHorizontal: 0,
    backgroundColor: 'transparent',
  },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  dropdownIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownTextWrap: {
    flex: 1,
  },
  dropdownMain: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  dropdownSub: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 1,
  },
  dropdownSeparator: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: 14,
  },
  textInput: {
    backgroundColor: colors.surface2,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md + 3,
    paddingVertical: spacing.md + 1,
    fontSize: fontSizes.lg,
    color: colors.text,
  },
  textInputFocused: {
    borderColor: colors.accent,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },

  /* ── Payout Options ── */
  payoutRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },

  /* ── Date Picker ── */
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface2,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md + 3,
    paddingVertical: spacing.md + 3,
  },
  datePickerBtnSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentLight,
  },
  datePickerText: {
    flex: 1,
    fontSize: fontSizes.lg,
    color: colors.text,
    fontWeight: '500',
  },
  datePickerPlaceholder: {
    color: colors.muted,
    fontWeight: '400',
  },
  datePickerWrap: {
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.sm,
    overflow: 'hidden',
  },
  datePickerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.xs,
  },
  datePickerModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  datePickerModeBtnText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.accent,
  },
  datePickerDoneBtn: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
  },
  datePickerDoneBtnText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.white,
  },
  payoutChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface2,
  },
  payoutChipActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentLight,
  },
  payoutIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  payoutLabel: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
  },
  payoutLabelActive: {
    color: colors.accent,
  },

  /* ── Visibility Selector ── */
  visibilityRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  visibilityChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface2,
  },
  visibilityChipActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentLight,
  },
  visibilityChipText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.muted,
  },
  visibilityChipTextActive: {
    color: colors.accent,
  },

  /* ── Buttons ── */
  submitBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    paddingVertical: spacing.md + 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  submitBtnDisabled: {
    opacity: 0.35,
  },
  submitBtnText: {
    color: colors.white,
    fontSize: fontSizes.lg,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  cancelBtn: {
    backgroundColor: colors.surface2,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: spacing.md + 1,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  cancelBtnText: {
    color: colors.text,
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },

  /* ── Loading / Error ── */
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.huge,
  },
  loadingText: {
    fontSize: fontSizes.body,
    color: colors.muted,
    marginTop: spacing.md,
  },
  errorText: {
    fontSize: fontSizes.body,
    color: colors.red,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  retryBtn: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
  },
  retryText: {
    color: colors.white,
    fontSize: fontSizes.md,
    fontWeight: '600',
  },
});
