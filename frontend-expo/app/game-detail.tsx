import React, {useCallback, useEffect, useMemo, useRef} from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Linking,
  Platform,
  Alert,
  Animated,
  Share,
} from 'react-native';
import {StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router, useFocusEffect} from 'expo-router';
import * as ExpoLinking from 'expo-linking';
import {Ionicons} from '@expo/vector-icons';
import {useActiveSession} from '../src/context/ActiveSessionContext';
import {useAuth} from '../src/context/AuthContext';
import {useColors, Colors, fonts, fontSizes, spacing, radii} from '../src/theme';

const GAME_EMOJI: Record<string, string> = {
  catan: '🏝️', poker: '🃏', chess: '♟️', mtg: '⚡',
  'd&d': '🐉', monopoly: '🎩', risk: '🌍',
};

function getEmoji(type: string) {
  const key = type.toLowerCase();
  for (const [k, v] of Object.entries(GAME_EMOJI)) {
    if (key.includes(k)) return v;
  }
  return '🎲';
}

function openMaps(lat: number | null, lng: number | null, address: string) {
  const encoded = encodeURIComponent(address);
  let url: string;
  if (lat !== null && lng !== null) {
    url = Platform.OS === 'ios'
      ? `maps://maps.apple.com/?ll=${lat},${lng}&q=${encoded}`
      : `https://maps.google.com/?q=${lat},${lng}`;
  } else {
    url = `https://maps.google.com/?q=${encoded}`;
  }
  Linking.openURL(url).catch(() => {
    Linking.openURL(`https://maps.google.com/?q=${encoded}`);
  });
}

function makeInviteLink(token: string) {
  return ExpoLinking.createURL(`/invite/${token}`);
}

async function parseApiResponse(res: Response) {
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* non-JSON body */ }
  return {json, text};
}

function makeStyles(c: Colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.bg,
    },

    // Hero
    hero: {
      height: 240,
      backgroundColor: '#020617',
      overflow: 'hidden',
    },
    heroEmojiBg: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    heroEmojiBgText: {
      fontSize: 140,
      opacity: 0.12,
    },
    heroOverlay: {
      ...StyleSheet.absoluteFillObject,
      // Simulate bottom-heavy gradient: transparent top → dark bottom
      backgroundColor: 'transparent',
    },
    heroOverlayBottom: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 140,
      backgroundColor: 'rgba(2, 6, 23, 0.85)',
    },
    backButton: {
      position: 'absolute',
      top: 48,
      left: 20,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(0,0,0,0.5)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.12)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    heroContent: {
      position: 'absolute',
      bottom: 20,
      left: 20,
      right: 20,
    },
    heroBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: c.accent,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 99,
      alignSelf: 'flex-start',
      marginBottom: 10,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.4,
      shadowRadius: 8,
      elevation: 4,
    },
    heroBadgeDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: '#ffffff',
    },
    heroBadgeText: {
      fontSize: fontSizes.xs,
      fontWeight: '800',
      color: '#ffffff',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      fontFamily: fonts.sans,
    },
    heroTitle: {
      fontSize: 28,
      fontWeight: '800',
      color: '#ffffff',
      fontFamily: fonts.sans,
      letterSpacing: -0.3,
    },
    heroLocation: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginTop: 6,
    },
    heroLocationText: {
      fontSize: fontSizes.sm,
      color: 'rgba(255,255,255,0.65)',
      fontFamily: fonts.sans,
    },

    // Roster
    rosterHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 12,
    },
    rosterTitle: {
      fontSize: fontSizes.lg,
      fontWeight: '700',
      color: c.text,
      fontFamily: fonts.sans,
    },
    rosterCount: {
      fontSize: fontSizes.sm,
      fontWeight: '700',
      color: c.muted,
      fontFamily: fonts.sans,
    },

    // Participant rows
    participantList: {
      paddingHorizontal: 20,
      gap: 10,
    },
    participantRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: c.surface,
      padding: 12,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 1,
    },
    participantLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
    },
    participantAvatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    participantAvatarText: {
      fontWeight: '700',
      color: c.text,
      fontSize: fontSizes.md,
      fontFamily: fonts.sans,
    },
    participantName: {
      fontWeight: '700',
      color: c.text,
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
    },
    participantBadges: {
      flexDirection: 'row',
      gap: 6,
      alignItems: 'center',
    },
    paidBadge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 6,
    },
    paidBadgeText: {
      fontSize: fontSizes.xs,
      fontWeight: '700',
      color: c.muted,
      textTransform: 'uppercase',
      letterSpacing: 0.3,
      fontFamily: fonts.sans,
    },
    hostBadge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      backgroundColor: c.accentLight,
      borderRadius: 6,
    },
    hostBadgeText: {
      fontSize: fontSizes.xs,
      fontWeight: '700',
      color: c.accent,
      textTransform: 'uppercase',
      letterSpacing: 0.3,
      fontFamily: fonts.sans,
    },
    moreBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    inviteCard: {
      marginHorizontal: 20,
      marginTop: 20,
      padding: spacing.md,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radii.xl,
      gap: spacing.sm,
    },
    inviteHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    inviteTitle: {
      color: c.text,
      fontSize: fontSizes.body,
      fontWeight: '800',
      fontFamily: fonts.sans,
    },
    inviteLinkText: {
      color: c.muted,
      fontSize: fontSizes.sm,
      fontFamily: fonts.sans,
    },
    inviteActions: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    inviteActionBtn: {
      flex: 1,
      height: 42,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface2,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
    },
    inviteActionText: {
      color: c.text2,
      fontSize: fontSizes.sm,
      fontWeight: '800',
      fontFamily: fonts.sans,
    },

    // Footer
    footer: {
      backgroundColor: c.surface,
      borderTopWidth: 1,
      borderTopColor: c.border,
      paddingHorizontal: 20,
      paddingTop: 14,
      paddingBottom: 18,
      gap: 10,
    },
    footerBtn: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      backgroundColor: c.accent,
      borderRadius: 18,
      paddingVertical: 15,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 5,
    },
    footerBtnText: {
      color: '#ffffff',
      fontSize: fontSizes.body,
      fontWeight: '700',
      fontFamily: fonts.sans,
    },
    footerBtnSecondary: {
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.border,
      shadowOpacity: 0,
      elevation: 0,
    },
    footerBtnSecondaryText: {
      color: c.text,
    },
    footerBtnRed: {
      backgroundColor: c.red,
      shadowColor: c.red,
    },
    footerBtnOutlineRed: {
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: c.red,
      shadowOpacity: 0,
      elevation: 0,
    },
    footerBtnOutlineRedText: {
      color: c.red,
    },
    footerNeedMore: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingVertical: 15,
      backgroundColor: c.surface2,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
    },
    footerNeedMoreText: {
      color: c.muted,
      fontSize: fontSizes.body,
      fontFamily: fonts.sans,
      fontWeight: '600',
    },
    scrollContent: {
      paddingBottom: spacing.huge,
    },
  });
}

export default function GameDetailScreen() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const {activeSession, refresh} = useActiveSession();
  const {token} = useAuth();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  const isFocusedRef = useRef(false);
  useFocusEffect(useCallback(() => {
    isFocusedRef.current = true;
    return () => { isFocusedRef.current = false; };
  }, []));

  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {toValue: 0.35, duration: 750, useNativeDriver: true}),
        Animated.timing(pulseAnim, {toValue: 1, duration: 750, useNativeDriver: true}),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  // Only navigate back when this screen is the active top-of-stack screen. Without
  // the focus guard, game-detail fires router.back() from the background while the
  // host is on result-status/game-over, causing the unwanted backward slide.
  useEffect(() => {
    if (!activeSession && isFocusedRef.current) {
      const t = setTimeout(() => router.back(), 0);
      return () => clearTimeout(t);
    }
  }, [activeSession]);

  if (!activeSession) return null;

  const {role, session} = activeSession;
  const isOpen = session.status === 'OPEN';
  const isInProgress = session.status === 'INPROGRESS';
  const isClosed = session.status === 'CLOSED';
  const emoji = getEmoji(session.type);
  const inviteLink = session.inviteLinkToken ? makeInviteLink(session.inviteLinkToken) : '';
  const canHostShareInvite = role === 'host' && isOpen && !!inviteLink;

  const statusLabel = isInProgress ? '🎮 IN PROGRESS' : isClosed ? 'GAME OVER' : 'OPEN';

  const showInviteLink = () => {
    if (!inviteLink) return;
    Alert.alert('Invite Link', inviteLink);
  };

  const shareInviteLink = async () => {
    if (!inviteLink) return;
    try {
      await Share.share({message: inviteLink});
    } catch {}
  };

  const handleKick = (participantId: number, userName: string) => {
    Alert.alert(
      'Remove Player',
      `Remove ${userName} from this session?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${session.id}/participants/${participantId}/kick`,
                {method: 'PATCH', headers: {Authorization: `Bearer ${token}`}},
              );
              const text = await res.text();
              if (!res.ok) {
                let msg = 'Could not remove player';
                try { msg = JSON.parse(text)?.message || msg; } catch {}
                Alert.alert('Error', msg);
              }
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const handlePlayerActions = (participantId: number, profileId: number, userName: string) => {
    Alert.alert(
      userName,
      undefined,
      [
        {
          text: 'Make Host',
          onPress: () => handleTransferHost(profileId, userName),
        },
        {
          text: 'Remove from Game',
          style: 'destructive',
          onPress: () => handleKick(participantId, userName),
        },
        {text: 'Cancel', style: 'cancel'},
      ],
    );
  };

  const handleTransferHost = (newHostProfileId: number, userName: string) => {
    Alert.alert(
      'Make Host',
      `Make ${userName} the new host? You will become a regular player.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Make Host',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${session.id}/transfer-host`,
                {
                  method: 'PATCH',
                  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
                  body: JSON.stringify({newHostProfileId}),
                },
              );
              const {json, text} = await parseApiResponse(res);
              if (!res.ok) {
                Alert.alert('Error', json?.message || `Could not transfer host: ${text.slice(0, 200)}`);
              }
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const handleLeave = () => {
    Alert.alert(
      'Leave Game',
      'Are you sure you want to leave this game?',
      [
        {text: 'No', style: 'cancel'},
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${session.id}/leave`,
                {method: 'POST', headers: {Authorization: `Bearer ${token}`}},
              );
              const {json, text} = await parseApiResponse(res);
              if (!res.ok) {
                Alert.alert('Error', json?.message || `Could not leave: ${text.slice(0, 200)}`);
                return;
              }
              refresh();
              router.back();
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Game',
      'Are you sure you want to cancel this game? All players will be removed.',
      [
        {text: 'Keep Game', style: 'cancel'},
        {
          text: 'Cancel Game',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${session.id}/status`,
                {
                  method: 'PATCH',
                  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
                  body: JSON.stringify({status: 'CANCELLED'}),
                },
              );
              const {json, text} = await parseApiResponse(res);
              if (!res.ok) {
                Alert.alert('Error', json?.message || `Could not cancel: ${text.slice(0, 200)}`);
                return;
              }
              refresh();
              router.back();
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const handleEndGame = () => {
    Alert.alert(
      'End Game',
      'Are you sure you want to end the game?',
      [
        {text: 'Not yet', style: 'cancel'},
        {
          text: 'End Game',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${session.id}/status`,
                {
                  method: 'PATCH',
                  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
                  body: JSON.stringify({status: 'CLOSED'}),
                },
              );
              const {json, text} = await parseApiResponse(res);
              if (!res.ok) {
                Alert.alert('Error', json?.message || `Could not end game: ${text.slice(0, 200)}`);
                return;
              }
              refresh();
              router.push('/log-result');
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const handleStartGame = () => {
    Alert.alert(
      'Start Game',
      'This will lock the session and begin the game. Ready?',
      [
        {text: 'Not yet', style: 'cancel'},
        {
          text: 'Start Game',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${session.id}/status`,
                {
                  method: 'PATCH',
                  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
                  body: JSON.stringify({status: 'INPROGRESS'}),
                },
              );
              const {json, text} = await parseApiResponse(res);
              if (!res.ok) {
                Alert.alert('Error', json?.message || `Could not start game: ${text.slice(0, 200)}`);
                return;
              }
              refresh();
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const renderFooter = () => {
    if (role === 'host') {
      if (isInProgress) {
        return (
          <View style={styles.footer}>
            <Pressable style={styles.footerBtn} onPress={handleEndGame}>
              <Ionicons name="flag-outline" size={18} color="#ffffff" />
              <Text style={styles.footerBtnText}>End Game & Log Winner</Text>
            </Pressable>
            <Pressable style={[styles.footerBtn, styles.footerBtnOutlineRed]} onPress={handleCancel}>
              <Ionicons name="close-circle-outline" size={18} color={c.red} />
              <Text style={[styles.footerBtnText, styles.footerBtnOutlineRedText]}>Cancel Game</Text>
            </Pressable>
          </View>
        );
      }
      if (isOpen) {
        return (
          <View style={styles.footer}>
            {session.spotsFilled >= 2 ? (
              <Pressable style={styles.footerBtn} onPress={handleStartGame}>
                <Ionicons name="play-circle-outline" size={18} color="#ffffff" />
                <Text style={styles.footerBtnText}>Start Game</Text>
              </Pressable>
            ) : (
              <View style={styles.footerNeedMore}>
                <Ionicons name="people-outline" size={18} color={c.muted} />
                <Text style={styles.footerNeedMoreText}>
                  Need {2 - session.spotsFilled} more player{2 - session.spotsFilled !== 1 ? 's' : ''} to start
                </Text>
              </View>
            )}
            <Pressable style={[styles.footerBtn, styles.footerBtnOutlineRed]} onPress={handleCancel}>
              <Ionicons name="close-circle-outline" size={18} color={c.red} />
              <Text style={[styles.footerBtnText, styles.footerBtnOutlineRedText]}>Cancel Game</Text>
            </Pressable>
          </View>
        );
      }
      if (isClosed) {
        if (!session.gameResult) {
          return (
            <View style={styles.footer}>
              <Pressable style={styles.footerBtn} onPress={() => router.push('/log-result')}>
                <Ionicons name="trophy-outline" size={18} color="#ffffff" />
                <Text style={styles.footerBtnText}>Log Winner</Text>
              </Pressable>
            </View>
          );
        } else {
          return (
            <View style={styles.footer}>
              <Pressable
                style={[styles.footerBtn, styles.footerBtnSecondary]}
                onPress={() => router.push('/result-status')}>
                <Ionicons name="stats-chart-outline" size={18} color={c.text} />
                <Text style={[styles.footerBtnText, styles.footerBtnSecondaryText]}>View Result Status</Text>
              </Pressable>
            </View>
          );
        }
      }
      return null;
    }

    // Player role
    if (!isClosed) {
      return (
        <View style={styles.footer}>
          <Pressable style={[styles.footerBtn, styles.footerBtnRed]} onPress={handleLeave}>
            <Ionicons name="exit-outline" size={18} color="#ffffff" />
            <Text style={styles.footerBtnText}>Leave Game</Text>
          </Pressable>
        </View>
      );
    }

    return null;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Hero */}
      <View style={styles.hero}>
        {/* Emoji background */}
        <View style={styles.heroEmojiBg}>
          <Text style={styles.heroEmojiBgText}>{emoji}</Text>
        </View>
        {/* Bottom dark overlay (simulates gradient) */}
        <View style={styles.heroOverlayBottom} />
        {/* Back button */}
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={20} color="#ffffff" />
        </Pressable>
        {/* Hero content */}
        <View style={styles.heroContent}>
          <View style={styles.heroBadge}>
            <Animated.View style={[styles.heroBadgeDot, {opacity: pulseAnim}]} />
            <Text style={styles.heroBadgeText}>{statusLabel}</Text>
          </View>
          <Text style={styles.heroTitle} numberOfLines={2}>{session.title}</Text>
          <Pressable
            style={styles.heroLocation}
            onPress={() => openMaps(session.latitude, session.longitude, session.location)}>
            <Ionicons name="location-outline" size={13} color="rgba(255,255,255,0.65)" />
            <Text style={styles.heroLocationText} numberOfLines={1}>{session.location}</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{flex: 1}}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {canHostShareInvite && (
          <View style={styles.inviteCard}>
            <View style={styles.inviteHeader}>
              <Ionicons name="link-outline" size={18} color={c.accent} />
              <Text style={styles.inviteTitle}>Invite Link</Text>
            </View>
            <Text style={styles.inviteLinkText} numberOfLines={1}>{inviteLink}</Text>
            <View style={styles.inviteActions}>
              <Pressable style={styles.inviteActionBtn} onPress={showInviteLink}>
                <Ionicons name="copy-outline" size={16} color={c.text2} />
                <Text style={styles.inviteActionText}>Copy URL</Text>
              </Pressable>
              <Pressable style={styles.inviteActionBtn} onPress={shareInviteLink}>
                <Ionicons name="share-social-outline" size={16} color={c.text2} />
                <Text style={styles.inviteActionText}>Share URL</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Roster header */}
        <View style={styles.rosterHeader}>
          <Text style={styles.rosterTitle}>Session Roster</Text>
          <Text style={styles.rosterCount}>{session.spotsFilled}/{session.spotsAvailable} Joined</Text>
        </View>

        {/* Participant list */}
        <View style={styles.participantList}>
          {session.participants.length === 0 ? (
            <Text style={{color: c.muted, textAlign: 'center', paddingVertical: spacing.lg, fontFamily: fonts.sans}}>
              No one has joined yet.
            </Text>
          ) : (
            session.participants.map((p) => {
              const isHost = p.profile.id === session.host.id;
              return (
                <View key={p.profile.id} style={styles.participantRow}>
                  <View style={styles.participantLeft}>
                    <View style={styles.participantAvatar}>
                      <Text style={styles.participantAvatarText}>
                        {p.profile.userName[0].toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.participantName}>{p.profile.userName}</Text>
                  </View>
                  <View style={styles.participantBadges}>
                    {session.price > 0 && (
                      <View style={styles.paidBadge}>
                        <Text style={styles.paidBadgeText}>PAID</Text>
                      </View>
                    )}
                    {isHost && (
                      <View style={styles.hostBadge}>
                        <Text style={styles.hostBadgeText}>HOST</Text>
                      </View>
                    )}
                    {role === 'host' && !isHost && (
                      <Pressable
                        style={styles.moreBtn}
                        onPress={() => handlePlayerActions(p.id, p.profile.id, p.profile.userName)}>
                        <Ionicons name="ellipsis-horizontal" size={16} color={c.muted} />
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {renderFooter()}
    </SafeAreaView>
  );
}
