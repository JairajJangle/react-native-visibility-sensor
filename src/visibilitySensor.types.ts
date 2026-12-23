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
  disabled?: boolean;
  triggerOnce?: boolean;
  delay?: number | undefined;
  threshold?: VisibilitySensorThreshold;
}

export interface VisibilitySensorRef {
  getInnerRef: () => InnerViewRef | null;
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
