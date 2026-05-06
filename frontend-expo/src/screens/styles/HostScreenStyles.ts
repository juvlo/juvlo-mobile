import {StyleSheet, Dimensions} from 'react-native';
import type {Colors} from '../../theme';
import {fonts, fontSizes, spacing, radii} from '../../theme';

const SCREEN_HEIGHT = Dimensions.get('window').height;

export function makeStyles(c: Colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.bg,
    },

    // ── Page Header ───────────────────────────────────────────────────────────
    header: {
      paddingHorizontal: 24,
      paddingTop: 20,
      paddingBottom: 8,
    },
    title: {
      fontSize: 28,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
    },
    subtitle: {
      color: c.muted,
      fontSize: fontSizes.md,
      marginTop: 3,
      fontFamily: fonts.sans,
    },
    scrollContent: {
      paddingBottom: spacing.tabBar,
    },

    // ── Section Label ─────────────────────────────────────────────────────────
    sectionLabel: {
      fontSize: 18,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
      paddingHorizontal: 24,
      marginTop: 8,
      marginBottom: 12,
    },

    // ── Active Session Card ───────────────────────────────────────────────────
    activeSection: {
      paddingHorizontal: 16,
      paddingBottom: 16,
    },
    activeCard: {
      backgroundColor: c.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden',
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.07,
      shadowRadius: 12,
      elevation: 4,
    },
    activeCardPressed: {
      opacity: 0.95,
      transform: [{scale: 0.99}],
    },
    // Orange left accent bar
    leftBar: {
      position: 'absolute',
      top: 0,
      left: 0,
      bottom: 0,
      width: 5,
      backgroundColor: c.accent,
      zIndex: 2,
    },
    activeCardInner: {
      padding: 20,
      paddingLeft: 22,
    },
    activeCardHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 16,
    },
    activeCardLeft: {
      flex: 1,
    },
    statusBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: c.accentLight,
      borderWidth: 1,
      borderColor: c.accent + '40',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 99,
      alignSelf: 'flex-start',
      marginBottom: 10,
    },
    statusBadgeAmber: {
      backgroundColor: c.amberLight,
      borderColor: c.amber + '40',
    },
    statusBadgeRed: {
      backgroundColor: c.redLight,
      borderColor: c.red + '40',
    },
    pulseDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: c.accent,
    },
    pulseDotAmber: {
      backgroundColor: c.amber,
    },
    pulseDotRed: {
      backgroundColor: c.red,
    },
    statusText: {
      fontSize: 11,
      fontWeight: '800',
      color: c.accent,
      fontFamily: fonts.sans,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    statusTextAmber: {
      color: c.amber,
    },
    statusTextRed: {
      color: c.red,
    },
    activeCardTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
      marginBottom: 4,
    },
    activeCardLocation: {
      fontSize: 13,
      color: c.muted,
      fontFamily: fonts.sans,
    },
    playIconWrap: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 12,
      borderWidth: 1,
      borderColor: c.border,
    },

    // Footer (avatars + status hint)
    activeCardFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderTopWidth: 1,
      borderTopColor: c.border,
      paddingTop: 14,
      marginTop: 4,
    },
    avatarStack: {
      flexDirection: 'row',
    },
    stackAvatar: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: c.bg2,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: c.surface,
    },
    stackAvatarText: {
      fontSize: 12,
      fontWeight: '700',
      color: c.text2,
      fontFamily: fonts.sans,
    },
    footerHint: {
      fontSize: 13,
      fontWeight: '700',
      color: c.accent,
      fontFamily: fonts.sans,
    },
    footerHintMuted: {
      color: c.muted,
    },

    // ── Host / Player action buttons ──────────────────────────────────────────
    actionsRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      paddingTop: spacing.sm,
      marginTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    actionBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1.5,
    },
    actionBtnText: {
      fontSize: 13,
      fontWeight: '700',
      fontFamily: fonts.sans,
    },
    startBtn: {
      backgroundColor: c.accent,
      borderColor: c.accent,
    },
    startBtnText: {
      color: c.white,
    },
    endBtn: {
      backgroundColor: c.red,
      borderColor: c.red,
    },
    endBtnText: {
      color: c.white,
    },
    editBtn: {
      backgroundColor: 'transparent',
      borderColor: c.accent,
    },
    editBtnText: {
      color: c.accent,
    },
    cancelSessionBtn: {
      backgroundColor: 'transparent',
      borderColor: c.red,
    },
    cancelSessionBtnText: {
      color: c.red,
    },
    hintRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 8,
      marginTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    hintText: {
      fontSize: 13,
      color: c.muted,
      fontFamily: fonts.sans,
    },

    // ── Empty State (dashed host CTA) ─────────────────────────────────────────
    emptyWrap: {
      paddingHorizontal: 24,
      paddingTop: 12,
    },
    hostCTA: {
      backgroundColor: c.bg2,
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: c.border2,
      borderRadius: 24,
      paddingVertical: 32,
      alignItems: 'center',
      justifyContent: 'center',
    },
    hostCTAIconWrap: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    hostCTATitle: {
      fontSize: 18,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
      marginBottom: 4,
    },
    hostCTASub: {
      fontSize: 13,
      color: c.muted,
      fontFamily: fonts.sans,
    },
    hostCTAPressed: {
      opacity: 0.8,
    },

    // ── Loading skeleton ──────────────────────────────────────────────────────
    skeletonCard: {
      backgroundColor: c.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: c.border,
      marginHorizontal: 16,
      marginBottom: 12,
      height: 148,
      overflow: 'hidden',
      padding: 20,
    },
    skeletonBar: {
      width: 5,
      position: 'absolute',
      top: 0,
      left: 0,
      bottom: 0,
      backgroundColor: c.bg2,
    },
    skeletonBadge: {
      height: 22,
      width: 100,
      borderRadius: 99,
      backgroundColor: c.bg2,
      marginBottom: 12,
    },
    skeletonTitle: {
      height: 20,
      width: '70%',
      borderRadius: 8,
      backgroundColor: c.bg2,
      marginBottom: 8,
    },
    skeletonSub: {
      height: 14,
      width: '45%',
      borderRadius: 6,
      backgroundColor: c.bg2,
    },

    // ── Modal / Sheet ─────────────────────────────────────────────────────────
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
      backgroundColor: c.overlay,
    },
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderTopWidth: 1.5,
      borderColor: c.border,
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
      backgroundColor: c.border2,
    },
    sheetTitle: {
      fontSize: 24,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
      marginBottom: 3,
      marginTop: spacing.md,
    },
    sheetSub: {
      fontSize: fontSizes.md,
      color: c.muted,
      marginBottom: spacing.xl,
      fontFamily: fonts.sans,
    },

    // ── Form Fields ───────────────────────────────────────────────────────────
    inputGroup: {
      marginBottom: spacing.lg,
    },
    inputLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: c.muted,
      textTransform: 'uppercase',
      letterSpacing: 1,
      marginBottom: 7,
      fontFamily: fonts.sans,
    },
    locationLabelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 7,
    },
    useCurrentLocation: {
      fontSize: 12,
      color: c.accent,
      fontWeight: '600',
      fontFamily: fonts.sans,
    },
    locationError: {
      marginTop: 5,
      fontSize: 12,
      color: c.red,
      fontFamily: fonts.sans,
    },
    dropdownList: {
      marginTop: 6,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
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
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dropdownTextWrap: {
      flex: 1,
    },
    dropdownMain: {
      fontSize: 14,
      fontWeight: '600',
      color: c.text,
      fontFamily: fonts.sans,
    },
    dropdownSub: {
      fontSize: 12,
      color: c.muted,
      marginTop: 1,
      fontFamily: fonts.sans,
    },
    dropdownSeparator: {
      height: 1,
      backgroundColor: c.border,
      marginHorizontal: 14,
    },
    textInput: {
      backgroundColor: c.surface2,
      borderRadius: radii.md,
      borderWidth: 1.5,
      borderColor: c.border,
      paddingHorizontal: spacing.md + 3,
      paddingVertical: spacing.md + 1,
      fontSize: fontSizes.lg,
      color: c.text,
      fontFamily: fonts.sans,
    },
    textInputFocused: {
      borderColor: c.accent,
      shadowColor: c.accent,
      shadowOpacity: 0.15,
      shadowRadius: 6,
      shadowOffset: {width: 0, height: 0},
    },
    row: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    flex1: {
      flex: 1,
    },

    // ── Payout Options ────────────────────────────────────────────────────────
    payoutRow: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    payoutChip: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: spacing.md,
      borderRadius: radii.md,
      borderWidth: 1.5,
      borderColor: c.border,
      backgroundColor: c.surface2,
    },
    payoutChipActive: {
      borderColor: c.accent,
      backgroundColor: c.accentLight,
    },
    payoutIcon: {
      fontSize: 20,
      marginBottom: 4,
    },
    payoutLabel: {
      fontSize: fontSizes.xs,
      fontWeight: '700',
      color: c.muted,
      textTransform: 'uppercase',
      fontFamily: fonts.sans,
    },
    payoutLabelActive: {
      color: c.accent,
    },

    // ── Date Picker ───────────────────────────────────────────────────────────
    datePickerBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: c.surface2,
      borderRadius: radii.md,
      borderWidth: 1.5,
      borderColor: c.border,
      paddingHorizontal: spacing.md + 3,
      paddingVertical: spacing.md + 3,
    },
    datePickerBtnSelected: {
      borderColor: c.accent,
      backgroundColor: c.accentLight,
    },
    datePickerText: {
      flex: 1,
      fontSize: fontSizes.lg,
      color: c.text,
      fontWeight: '500',
      fontFamily: fonts.sans,
    },
    datePickerPlaceholder: {
      color: c.muted,
      fontWeight: '400',
    },
    datePickerWrap: {
      marginTop: spacing.sm,
      backgroundColor: c.surface,
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: c.border,
      padding: spacing.sm,
      overflow: 'hidden',
    },
    datePickerActions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: c.border,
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
      color: c.accent,
      fontFamily: fonts.sans,
    },
    datePickerDoneBtn: {
      paddingVertical: spacing.xs,
      paddingHorizontal: spacing.md,
      borderRadius: radii.md,
      backgroundColor: c.accent,
    },
    datePickerDoneBtnText: {
      fontSize: fontSizes.sm,
      fontWeight: '700',
      color: c.white,
      fontFamily: fonts.sans,
    },

    // ── Visibility Selector ───────────────────────────────────────────────────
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
      borderColor: c.border,
      backgroundColor: c.surface2,
    },
    visibilityChipActive: {
      borderColor: c.accent,
      backgroundColor: c.accentLight,
    },
    visibilityChipText: {
      fontSize: fontSizes.sm,
      fontWeight: '600',
      color: c.muted,
      fontFamily: fonts.sans,
    },
    visibilityChipTextActive: {
      color: c.accent,
    },

    // ── Submit Buttons ────────────────────────────────────────────────────────
    submitBtn: {
      backgroundColor: c.accent,
      borderRadius: radii.lg,
      paddingVertical: spacing.md + 3,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.sm,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    submitBtnDisabled: {
      opacity: 0.35,
      shadowOpacity: 0,
      elevation: 0,
    },
    submitBtnPressed: {
      opacity: 0.88,
      transform: [{scale: 0.98}],
    },
    submitBtnText: {
      color: c.white,
      fontSize: fontSizes.lg,
      fontWeight: '700',
      letterSpacing: 0.3,
      fontFamily: fonts.sans,
    },
    cancelBtn: {
      backgroundColor: c.surface2,
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: c.border,
      paddingVertical: spacing.md + 1,
      alignItems: 'center',
      marginTop: spacing.sm,
    },
    cancelBtnText: {
      color: c.text,
      fontSize: fontSizes.lg,
      fontWeight: '700',
      fontFamily: fonts.sans,
    },

    // ── Loading / Error ───────────────────────────────────────────────────────
    centerWrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingTop: spacing.huge,
    },
    loadingText: {
      fontSize: fontSizes.body,
      color: c.muted,
      marginTop: spacing.md,
      fontFamily: fonts.sans,
    },
    errorText: {
      fontSize: fontSizes.body,
      color: c.red,
      textAlign: 'center',
      paddingHorizontal: spacing.xl,
      fontFamily: fonts.sans,
    },
    retryBtn: {
      marginTop: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      borderRadius: radii.md,
      backgroundColor: c.accent,
    },
    retryText: {
      color: c.white,
      fontSize: fontSizes.md,
      fontWeight: '600',
      fontFamily: fonts.sans,
    },
  });
}
