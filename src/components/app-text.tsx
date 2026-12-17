import { Text, type TextProps } from 'react-native';

import { cn } from '@/lib/cn';

const weights = {
  regular: 'font-regular',
  medium: 'font-medium',
  semi: 'font-semi',
  strong: 'font-strong',
};

const tones = {
  content: 'text-content',
  muted: 'text-muted',
  accent: 'text-accent',
  onAccent: 'text-on-accent',
  positive: 'text-positive',
  negative: 'text-negative',
};

type Props = TextProps & { weight?: keyof typeof weights; tone?: keyof typeof tones };

export function AppText({ weight = 'regular', tone = 'content', className, ...props }: Props) {
  return <Text {...props} className={cn(weights[weight], tones[tone], className)} />;
}
