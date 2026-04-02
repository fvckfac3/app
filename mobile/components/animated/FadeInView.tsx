import { useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { MotiView } from 'moti';

interface FadeInViewProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

export default function FadeInView({ 
  children, 
  delay = 0, 
  duration = 600,
  style 
}: FadeInViewProps) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 20 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{
        type: 'timing',
        duration,
        delay,
      }}
      style={style}
    >
      {children}
    </MotiView>
  );
}