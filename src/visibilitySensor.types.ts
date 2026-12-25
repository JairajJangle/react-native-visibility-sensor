import type { ElementRef } from 'react';
import type { View, ViewProps } from 'react-native';

// The default React Native types declare `View` as a class up to 0.86 and as a
// function component from 0.87, where the `View` type is no longer the instance.
// The intersection exposes the instance methods on every version and stays
// assignable to code that annotates the result as `View`.
export type InnerViewRef = View & ElementRef<typeof View>;

export interface VisibilitySensorProps extends ViewProps {
  onChange: (visible: boolean) => void;
  onPercentChange?: (percentVisible: number) => void;
  onPositionChange?: (position: VisibilitySensorPosition) => void;
  disabled?: boolean;
  triggerOnce?: boolean;
  delay?: number | undefined;
  threshold?: VisibilitySensorThreshold;
}

export interface VisibilitySensorRef {
  getInnerRef: () => InnerViewRef | null;
}

// Centre of the sensor inside the viewport: 0 is the top or left edge,
// 0.5 is the middle, 1 is the bottom or right edge
export interface VisibilitySensorPosition {
  x: number;
  y: number;
}

export interface VisibilitySensorThreshold {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

export interface RectDimensionsState {
  rectTop: number;
  rectBottom: number;
  rectWidth: number;
  rectHeight: number;
  rectLeft: number;
  rectRight: number;
}
