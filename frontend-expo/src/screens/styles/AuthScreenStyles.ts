import {StyleSheet} from 'react-native';
import {colors, fonts, fontSizes, spacing, radii} from '../../theme';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.huge,
    paddingBottom: spacing.xxxl,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xxxl,
  },
  logoEmoji: {
    fontSize: 44,
    marginBottom: spacing.sm,
  },
  logoText: {
    fontFamily: fonts.serif,
    fontSize: 26,
    color: colors.accentDark,
    letterSpacing: -0.5,
  },
  logoAccent: {
    fontStyle: 'italic',
    color: colors.amber,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.title,
    color: colors.accentDark,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.md,
    color: colors.muted,
    marginBottom: spacing.xxl,
    lineHeight: 20,
  },
  oauthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  oauthBtnPressed: {
    backgroundColor: colors.bg2,
  },
  oauthIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    width: 28,
    textAlign: 'center',
  },
  oauthIconWrap: {
    width: 28,
    textAlign: 'center',
  },
  oauthLabel: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.lg,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
    textAlign: 'center',
    marginRight: 28,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    marginHorizontal: spacing.md,
    fontFamily: fonts.sans,
    fontSize: fontSizes.md,
    color: colors.muted,
  },
  label: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    letterSpacing: 1,
    marginBottom: 7,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontFamily: fonts.sans,
    fontSize: fontSizes.lg,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  inputError: {
    borderColor: colors.red,
  },
  errorText: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.sm,
    color: colors.red,
    marginTop: -spacing.md,
    marginBottom: spacing.lg,
  },
  nameRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  nameField: {
    flex: 1,
  },
  submitBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  submitBtnDisabled: {
    opacity: 0.35,
  },
  submitBtnPressed: {
    opacity: 0.88,
  },
  submitLabel: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.white,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  switchText: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.md,
    color: colors.muted,
  },
  switchLink: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.accent,
  },
});
