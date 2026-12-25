import type { ElementRef } from 'react';
import type { View, ViewProps } from 'react-native';

// The default React Native types declare `View` as a class up to 0.86 and as a
// function component from 0.87, where the `View` type is no longer the instance.
// The intersection exposes the instance methods on every version and stays
// assignable to code that annotates the result as `View`.
export type InnerViewRef = View & ElementRef<typeof View>;

export interface VisibilitySensorProps extends ViewProps {
  /** Called when the sensor becomes visible or hidden. */
  onChange: (visible: boolean) => void;
  /** Called when the visible percentage of the sensor changes. */
  onPercentChange?: (percentVisible: number) => void;
  /** Called when a visible sensor moves inside the window. Use it to find the most central item. */
  onPositionChange?: (position: VisibilitySensorPosition) => void;
  disabled?: boolean;
  triggerOnce?: boolean;
  delay?: number | undefined;
  threshold?: VisibilitySensorThreshold;
}

export interface VisibilitySensorRef {
  getInnerRef: () => InnerViewRef | null;
}

/** Centre of the sensor inside the window, after subtracting the thresholds. */
export interface VisibilitySensorPosition {
  /** 0 is the left edge, 0.5 the middle, 1 the right edge. */
  x: number;
  /** 0 is the top edge, 0.5 the middle, 1 the bottom edge. */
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
