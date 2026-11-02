import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { tabBar } from '@/constants/theme';

export type TabIconName = 'discover' | 'post' | 'ranks' | 'me';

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
      {name === 'me' && (
        <>
          <Path d="M4 3 L5.07 3 A1.6 1.6 0 0 0 8.27 3 L10.4 3 A1.6 1.6 0 0 0 13.6 3 L15.73 3 A1.6 1.6 0 0 0 18.93 3 L20 3 L20 4.4 A1.6 1.6 0 0 0 20 7.6 L20 10.4 A1.6 1.6 0 0 0 20 13.6 L20 16.4 A1.6 1.6 0 0 0 20 19.6 L20 21 L18.93 21 A1.6 1.6 0 0 0 15.73 21 L13.6 21 A1.6 1.6 0 0 0 10.4 21 L8.27 21 A1.6 1.6 0 0 0 5.07 21 L4 21 L4 19.6 A1.6 1.6 0 0 0 4 16.4 L4 13.6 A1.6 1.6 0 0 0 4 10.4 L4 7.6 A1.6 1.6 0 0 0 4 4.4 Z" />
          <Path
            d="M12 15.6c-.4 0-3.4-2-3.4-4.3a1.9 1.9 0 0 1 3.4-1.1 1.9 1.9 0 0 1 3.4 1.1c0 2.3-3 4.3-3.4 4.3z"
            fill={color}
            stroke="none"
          />
        </>
      )}
    </Svg>
  );
}
