import { Image } from 'expo-image';
import { View } from 'react-native';

import { ExerciseIllustration } from '@/src/components/ExerciseIllustration';
import { radii, stroke } from '@/src/theme/tokens';
import type { AppColor } from '@/src/theme/tokens';
import type { IllustrationKey } from '@/src/domain/types';

export function ExerciseVisual({
  imageUri,
  illustrationKey,
  size,
  backgroundKey,
  radius = 'card',
}: {
  imageUri: string | null;
  illustrationKey: IllustrationKey;
  size: number;
  backgroundKey?: AppColor;
  radius?: keyof typeof radii;
}) {
  if (imageUri) {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: radii[radius],
          overflow: 'hidden',
        }}
      >
        <Image
          source={{ uri: imageUri }}
          style={{ width: size, height: size }}
          contentFit="cover"
        />
      </View>
    );
  }

  return (
    <ExerciseIllustration
      illustrationKey={illustrationKey}
      size={size}
      backgroundKey={backgroundKey}
      radius={radius}
      strokeWidth={size <= 60 ? stroke.illustrationRow : stroke.illustration}
    />
  );
}
