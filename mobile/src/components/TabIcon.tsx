import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { tabBar } from '@/constants/theme';

export type TabIconName = 'discover' | 'post' | 'ranks';

type Props = {
  name: TabIconName;
  color: ColorValue;
  strokeWidth: number;
};

export function TabIcon({ name, color, strokeWidth }: Props) {
  return (
    <Svg
      width={tabBar.iconSize}
      height={tabBar.iconSize}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round">
      {name === 'discover' && (
        <>
          <Circle cx={11} cy={11} r={7} />
          <Path d="M20 20l-4-4" />
        </>
      )}
      {name === 'post' && (
        <>
          <Path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
          <Circle cx={12} cy={13.5} r={3.5} />
        </>
      )}
      {name === 'ranks' && (
        <>
          <Rect x={3} y={12} width={5} height={8} rx={1} />
          <Rect x={9.5} y={5} width={5} height={15} rx={1} />
          <Rect x={16} y={9} width={5} height={11} rx={1} />
        </>
      )}
    </Svg>
  );
}
