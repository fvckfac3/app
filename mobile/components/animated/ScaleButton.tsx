import { StyleProp, ViewStyle, TouchableOpacity } from 'react-native';
import { MotiView } from 'moti';
import { useState } from 'react';

interface ScaleButtonProps {
  children: React.ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  testID?: string;
}

export default function ScaleButton({ 
  children, 
  onPress, 
  style,
  disabled = false,
  testID
}: ScaleButtonProps) {
  const [pressed, setPressed] = useState(false);

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      activeOpacity={1}
      disabled={disabled}
      testID={testID}
    >
      <MotiView
        animate={{
          scale: pressed ? 0.96 : 1,
        }}
        transition={{
          type: 'timing',
          duration: 100,
        }}
        style={style}
      >
        {children}
      </MotiView>
    </TouchableOpacity>
  );
}