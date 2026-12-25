import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { type ScaledSize, useWindowDimensions, View } from 'react-native';
import {
  getPercentVisible,
  getPosition,
  isRectVisible,
  isSameRect,
} from './geometry';
import type {
  InnerViewRef,
  VisibilitySensorRef,
  VisibilitySensorPosition,
  VisibilitySensorProps,
  RectDimensionsState,
} from './visibilitySensor.types';

type Measurement = { rect: RectDimensionsState; window: ScaledSize };

const EMPTY_RECT: RectDimensionsState = {
  rectTop: 0,
  rectBottom: 0,
  rectLeft: 0,
  rectRight: 0,
  rectWidth: 0,
  rectHeight: 0,
};

function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delay === null || delay === undefined) {
      return;
    }

    const id = setInterval(() => savedCallback.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}

const VisibilitySensor = forwardRef<VisibilitySensorRef, VisibilitySensorProps>(
  (props, ref) => {
    const {
      onChange,
      onPercentChange,
      onPositionChange,
      disabled = false,
      triggerOnce = false,
      delay,
      threshold = {},
      children,
      ...rest
    } = props;

    useImperativeHandle(ref, () => ({
      getInnerRef: () => localRef.current,
    }));

    const window = useWindowDimensions();

    const localRef = useRef<InnerViewRef>(null);
    const isMountedRef = useRef(true);
    const isMeasuringRef = useRef(false);
    const lastPercentRef = useRef<number | undefined>(undefined);
    const lastPositionRef = useRef<VisibilitySensorPosition | undefined>(
      undefined
    );

    // A measurement is only valid for the window size it was taken in
    const [measurement, setMeasurement] = useState<Measurement>();
    const [lastValue, setLastValue] = useState<boolean | undefined>(undefined);
    const [active, setActive] = useState<boolean>(false);

    const measureInnerView = useCallback(() => {
      const view = localRef.current;
      if (!active || !view || isMeasuringRef.current) {
        return;
      }

      isMeasuringRef.current = true;

      view.measure(
        (
          _x: number,
          _y: number,
          width: number,
          height: number,
          pageX: number,
          pageY: number
        ) => {
          isMeasuringRef.current = false;

          // Measurements can be asynchronous and resolve after unmounting
          if (!isMountedRef.current) {
            return;
          }

          const rect = {
            rectTop: pageY,
            rectBottom: pageY + height,
            rectLeft: pageX,
            rectRight: pageX + width,
            rectWidth: width,
            rectHeight: height,
          };

          if (!measurement && isSameRect(rect, EMPTY_RECT)) {
            return; // The view has no layout yet
          }

          if (
            measurement?.window !== window ||
            !isSameRect(rect, measurement.rect)
          ) {
            setMeasurement({ rect, window });
          }
        }
      );
    }, [active, measurement, window]);

    useInterval(measureInnerView, delay || 100);

    const startWatching = useCallback(() => {
      if (!active) setActive(true);
    }, [active]);

    const stopWatching = useCallback(() => {
      if (active) {
        setActive(false);
        // Start with a fresh measurement when the sensor is reactivated
        setMeasurement(undefined);
      }
    }, [active]);

    // Measure as soon as the sensor becomes active instead of after the first interval
    useEffect(() => {
      if (!active || measurement) {
        return;
      }

      // Use setTimeout with 0 delay to ensure layout is complete
      const timer = setTimeout(measureInnerView, 0);
      return () => clearTimeout(timer);
    }, [active, measurement, measureInnerView]);

    useEffect(() => {
      isMountedRef.current = true;
      return () => {
        isMountedRef.current = false;
      };
    }, []);

    useEffect(() => {
      if (!disabled) {
        startWatching();
      }

      return () => {
        stopWatching();
      };
    }, [disabled, startWatching, stopWatching]);

    useEffect(() => {
      // Wait for a measurement that was taken in the current window
      if (!active || measurement?.window !== window) {
        return;
      }

      const { rect } = measurement;
      const isVisible = isRectVisible(rect, window, threshold);

      if (onPercentChange && rect.rectWidth > 0 && rect.rectHeight > 0) {
        const percentVisible = isVisible
          ? getPercentVisible(rect, window, threshold)
          : 0;

        if (lastPercentRef.current !== percentVisible) {
          lastPercentRef.current = percentVisible;
          onPercentChange(percentVisible);
        }
      }

      if (!isVisible) {
        // Report the position again when the view comes back
        lastPositionRef.current = undefined;
      } else if (onPositionChange) {
        const position = getPosition(rect, window, threshold);

        if (
          position &&
          (lastPositionRef.current?.x !== position.x ||
            lastPositionRef.current?.y !== position.y)
        ) {
          lastPositionRef.current = position;
          onPositionChange(position);
        }
      }

      if (lastValue !== isVisible) {
        setLastValue(isVisible);
        onChange(isVisible);
        if (isVisible && triggerOnce) {
          stopWatching();
        }
      }
    }, [
      measurement,
      window,
      lastValue,
      active,
      onPercentChange,
      onPositionChange,
      threshold,
      onChange,
      triggerOnce,
      stopWatching,
    ]);

    return (
      <View ref={localRef} {...rest}>
        {children}
      </View>
    );
  }
);

export default VisibilitySensor;
