import React, {useMemo} from 'react';
import {View, Pressable, StyleSheet, Platform, useColorScheme} from 'react-native';
import {BlurView} from 'expo-blur';
import {Ionicons} from '@expo/vector-icons';
import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {useColors, Colors} from '../theme';

const TABS: Record<string, {active: string; inactive: string}> = {
  index:   {active: 'home',    inactive: 'home-outline'},
  games:   {active: 'play',    inactive: 'play-outline'},
  friends: {active: 'people',  inactive: 'people-outline'},
  ranks:   {active: 'trophy',  inactive: 'trophy-outline'},
  profile: {active: 'person',  inactive: 'person-outline'},
};

function makeStyles(c: Colors) {
  return StyleSheet.create({
    // Outer shadow wrapper - no overflow:hidden so shadow is visible
    wrapper: {
      position: 'absolute',
      left: 0,
      right: 0,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: -6},
      shadowRadius: 14,
    },
    // Inner bar - overflow:hidden clips the BlurView to the top-rounded shape
    pill: {
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      overflow: 'hidden',
    },
    pillInner: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 28,
      paddingTop: 22,
      paddingBottom: 30,
    },
    tabItem: {
      alignItems: 'center',
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    activeDot: {
      position: 'absolute',
      bottom: -8,
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: c.accent,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 0},
      shadowOpacity: 0.8,
      shadowRadius: 5,
    },
  });
}

export default function CustomTabBar({state, navigation, insets}: BottomTabBarProps) {
  const c = useColors();
  const isDark = useColorScheme() === 'dark';
  const styles = useMemo(() => makeStyles(c), [c]);

  return (
    <View
      style={[
        styles.wrapper,
        {
          bottom: 0,
          shadowOpacity: isDark ? 0.35 : 0.10,
          elevation: 10,
        },
      ]}>
      <View style={styles.pill}>
        {/* Frosted glass layer */}
        <BlurView
          style={StyleSheet.absoluteFill}
          intensity={isDark ? 40 : 60}
          tint={isDark ? 'dark' : 'light'}
        />

        {/* Solid fallback for Android where BlurView has no effect */}
        {Platform.OS === 'android' && (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDark
                  ? 'rgba(15, 15, 20, 0.97)'
                  : 'rgba(255, 255, 255, 0.97)',
              },
            ]}
          />
        )}

        {/* Border overlay */}
        <View
          style={[
            StyleSheet.absoluteFill,
              {
              borderTopLeftRadius: 0,
              borderTopRightRadius: 0,
              borderWidth: 1,
              borderBottomWidth: 0,
              borderColor: isDark
                ? 'rgba(255, 255, 255, 0.1)'
                : 'rgba(255, 255, 255, 0.9)',
            },
          ]}
          pointerEvents="none"
        />

        {/* Tab items */}
        <View style={styles.pillInner}>
          {state.routes.map((route, index) => {
            const isFocused = state.index === index;
            const icons = TABS[route.name];
            if (!icons) return null;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const iconColor = isFocused
              ? c.accent
              : isDark ? '#64748b' : '#9ca3af';

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                style={styles.tabItem}
                hitSlop={8}>
                <Ionicons
                  name={(isFocused ? icons.active : icons.inactive) as any}
                  size={22}
                  color={iconColor}
                />
                {isFocused && <View style={styles.activeDot} />}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
