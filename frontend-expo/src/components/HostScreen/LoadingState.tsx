import React, {useEffect, useRef, useMemo} from 'react';
import {Animated, View} from 'react-native';
import {useColors} from '../../theme';
import {makeStyles} from '../../screens/styles/HostScreenStyles';

function SkeletonSessionCard() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {toValue: 0.9, duration: 650, useNativeDriver: true}),
        Animated.timing(opacity, {toValue: 0.4, duration: 650, useNativeDriver: true}),
      ]),
    ).start();
  }, [opacity]);

  return (
    <Animated.View style={[styles.skeletonCard, {opacity}]}>
      <View style={styles.skeletonBar} />
      <View style={styles.skeletonBadge} />
      <View style={styles.skeletonTitle} />
      <View style={styles.skeletonSub} />
    </Animated.View>
  );
}

export default function LoadingState() {
  return (
    <View style={{paddingTop: 8}}>
      <SkeletonSessionCard />
      <SkeletonSessionCard />
    </View>
  );
}
