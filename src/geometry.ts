import type { ScaledSize } from 'react-native';
import type {
  RectDimensionsState,
  VisibilitySensorPosition,
  VisibilitySensorThreshold,
} from './visibilitySensor.types';

export function isSameRect(a: RectDimensionsState, b: RectDimensionsState) {
  return (Object.keys(a) as (keyof RectDimensionsState)[]).every((key) =>
    Object.is(a[key], b[key])
  );
}

export function isRectVisible(
  rect: RectDimensionsState,
  window: ScaledSize,
  { top = 0, bottom = 0, left = 0, right = 0 }: VisibilitySensorThreshold
) {
  return (
    rect.rectTop + top <= window.height && // Top edge is within the bottom of the window
    rect.rectBottom - bottom >= 0 && // Bottom edge is within the top of the window
    rect.rectLeft + left <= window.width && // Left edge is within the right of the window
    rect.rectRight - right >= 0 // Right edge is within the left of the window
  );
}

// Thresholds reduce the viewport that percentages and positions refer to
function getViewport(
  window: ScaledSize,
  { top = 0, bottom = 0, left = 0, right = 0 }: VisibilitySensorThreshold
) {
  return {
    top,
    left,
    bottom: window.height - bottom,
    right: window.width - right,
  };
}

export function getPercentVisible(
  rect: RectDimensionsState,
  window: ScaledSize,
  threshold: VisibilitySensorThreshold
) {
  const viewport = getViewport(window, threshold);
  const visibleHeight =
    Math.min(viewport.bottom, rect.rectBottom) -
    Math.max(viewport.top, rect.rectTop);
  const visibleWidth =
    Math.min(viewport.right, rect.rectRight) -
    Math.max(viewport.left, rect.rectLeft);
  const visibleArea = Math.max(0, visibleHeight) * Math.max(0, visibleWidth);

  return Math.round((visibleArea / (rect.rectHeight * rect.rectWidth)) * 100);
}

// Returns undefined when the thresholds leave no viewport
export function getPosition(
  rect: RectDimensionsState,
  window: ScaledSize,
  threshold: VisibilitySensorThreshold
): VisibilitySensorPosition | undefined {
  const viewport = getViewport(window, threshold);
  const width = viewport.right - viewport.left;
  const height = viewport.bottom - viewport.top;
  if (width <= 0 || height <= 0) return undefined;

  return {
    x: ((rect.rectLeft + rect.rectRight) / 2 - viewport.left) / width,
    y: ((rect.rectTop + rect.rectBottom) / 2 - viewport.top) / height,
  };
}
