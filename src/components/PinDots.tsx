import React from 'react';
import { StyleSheet, View } from 'react-native';

interface PinDotsProps {
  length: number;
  maxLimit?: number;
}

export const PinDots: React.FC<PinDotsProps> = React.memo(({ length, maxLimit = 4 }) => {
  const dots = Array.from({ length: maxLimit }, (_, i) => i + 1);

  return (
    <View style={styles.dotsRow}>
      {dots.map((dotIndex) => {
        const isFilled = length >= dotIndex;
        return (
          <View
            key={dotIndex}
            style={[styles.dot, isFilled && styles.dotFilled]}
            testID={`pin-dot-${dotIndex}-${isFilled ? 'filled' : 'empty'}`}
          />
        );
      })}
    </View>
  );
});

PinDots.displayName = 'PinDots';

const styles = StyleSheet.create({
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 48,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#334155',
  },
  dotFilled: {
    backgroundColor: '#10B981',
    transform: [{ scale: 1.15 }],
  },
});
