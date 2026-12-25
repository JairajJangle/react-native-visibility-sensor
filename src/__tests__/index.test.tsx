import React, { createRef, useState } from 'react';
import { Dimensions, StyleSheet, Text, type View } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import {
  VisibilitySensor,
  type VisibilitySensorProps,
  type VisibilitySensorRef,
} from '../index';

type Rect = { x: number; y: number; width: number; height: number };
type MeasureCallback = (
  x: number,
  y: number,
  width: number,
  height: number,
  pageX: number,
  pageY: number
) => void;

const WINDOW = { width: 400, height: 800, scale: 1, fontScale: 1 };
const DEFAULT_INTERVAL = 100;

const INSIDE: Rect = { x: 0, y: 100, width: 200, height: 100 };
const BELOW: Rect = { x: 0, y: 900, width: 200, height: 100 };

const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

/**
 * Mounts a sensor whose native view reports `rect`. The first measurement is
 * scheduled on a timer, so the native method can be replaced after mounting.
 */
async function mountSensor(
  initialRect: Rect,
  props: Partial<VisibilitySensorProps> = {}
) {
  let rect = initialRect;
  const ref = createRef<VisibilitySensorRef>();
  const onChange = jest.fn();
  const measure = jest.fn((callback: MeasureCallback) =>
    callback(0, 0, rect.width, rect.height, rect.x, rect.y)
  );

  const element = (nextProps: Partial<VisibilitySensorProps>) => (
    <VisibilitySensor
      ref={ref}
      testID="sensor"
      onChange={onChange}
      {...nextProps}
    />
  );

  const view = await render(element(props));
  Object.assign(ref.current!.getInnerRef()!, { measure });

  return {
    ref,
    onChange,
    measure,
    moveTo: (nextRect: Rect) => {
      rect = nextRect;
    },
    update: async (nextProps: Partial<VisibilitySensorProps>) => {
      await view.rerender(element(nextProps));
    },
    unmount: async () => {
      await view.unmount();
    },
  };
}

beforeEach(() => {
  jest.useFakeTimers();
  Dimensions.set({ window: WINDOW, screen: WINDOW });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('rendering', () => {
  it('renders its children', async () => {
    await render(
      <VisibilitySensor onChange={jest.fn()}>
        <Text>content</Text>
      </VisibilitySensor>
    );

    expect(screen.getByText('content')).toBeTruthy();
  });

  it('forwards view and accessibility props to the wrapping view', async () => {
    await mountSensor(INSIDE, {
      style: { padding: 7 },
      accessible: true,
      accessibilityLabel: 'tracked item',
      accessibilityRole: 'summary',
      pointerEvents: 'none',
    });

    const view = screen.getByTestId('sensor', { includeHiddenElements: true });
    expect(StyleSheet.flatten(view.props.style)).toMatchObject({ padding: 7 });
    expect(view.props.accessible).toBe(true);
    expect(view.props.accessibilityLabel).toBe('tracked item');
    expect(view.props.accessibilityRole).toBe('summary');
    expect(view.props.pointerEvents).toBe('none');
  });

  it('does not leak sensor props to the wrapping view', async () => {
    await mountSensor(INSIDE, {
      onPercentChange: jest.fn(),
      disabled: false,
      triggerOnce: true,
      delay: 50,
      threshold: { top: 1 },
    });

    const { props } = screen.getByTestId('sensor');
    for (const name of [
      'onChange',
      'onPercentChange',
      'disabled',
      'triggerOnce',
      'delay',
      'threshold',
    ]) {
      expect(props).not.toHaveProperty(name);
    }
  });
});

describe('ref', () => {
  it('exposes the inner view while mounted and null afterwards', async () => {
    const { ref, unmount } = await mountSensor(INSIDE);
    const handle = ref.current!;

    expect(typeof handle.getInnerRef()!.measure).toBe('function');

    // Compiles only while the result stays assignable to `View`.
    const annotated: View | null = handle.getInnerRef();
    expect(annotated).not.toBeNull();

    await unmount();
    expect(ref.current).toBeNull();
    expect(handle.getInnerRef()).toBeNull();
  });
});

describe('onChange', () => {
  it('does not fire before the first measurement', async () => {
    const { onChange } = await mountSensor(INSIDE);
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    ['inside the window', INSIDE, true],
    ['partially below', { ...INSIDE, y: 750 }, true],
    ['partially above', { ...INSIDE, y: -50 }, true],
    ['touching the bottom edge', { ...INSIDE, y: 800 }, true],
    ['touching the top edge', { ...INSIDE, y: -100 }, true],
    ['larger than the window', { x: -9, y: -9, width: 999, height: 999 }, true],
    ['below', { ...INSIDE, y: 801 }, false],
    ['above', { ...INSIDE, y: -101 }, false],
    ['right of the window', { ...INSIDE, x: 401 }, false],
    ['left of the window', { ...INSIDE, x: -201 }, false],
  ])('reports a view %s', async (_name, rect, visible) => {
    const { onChange } = await mountSensor(rect);
    await advance(0);

    expect(onChange.mock.calls).toEqual([[visible]]);
  });

  it('fires only when visibility changes', async () => {
    const { onChange, moveTo } = await mountSensor(BELOW);
    await advance(DEFAULT_INTERVAL * 3);
    expect(onChange.mock.calls).toEqual([[false]]);

    moveTo(INSIDE);
    await advance(DEFAULT_INTERVAL);
    moveTo({ ...INSIDE, y: 200 });
    await advance(DEFAULT_INTERVAL);
    expect(onChange.mock.calls).toEqual([[false], [true]]);

    moveTo(BELOW);
    await advance(DEFAULT_INTERVAL);
    expect(onChange.mock.calls).toEqual([[false], [true], [false]]);
  });

  it('calls the latest callback', async () => {
    const { onChange, moveTo, update } = await mountSensor(INSIDE);
    await advance(0);

    const latest = jest.fn();
    await update({ onChange: latest });
    expect(latest).not.toHaveBeenCalled();

    moveTo(BELOW);
    await advance(DEFAULT_INTERVAL);
    expect(onChange.mock.calls).toEqual([[true]]);
    expect(latest.mock.calls).toEqual([[false]]);
  });

  it('uses the new window size once the view is measured again', async () => {
    const { onChange, moveTo } = await mountSensor({ ...INSIDE, y: 700 });
    await advance(0);

    const landscape = { ...WINDOW, width: 800, height: 400 };
    await act(async () => {
      Dimensions.set({ window: landscape, screen: landscape });
    });
    moveTo({ ...INSIDE, y: 690 });
    await advance(DEFAULT_INTERVAL);

    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });
});

describe('window change', () => {
  const resizeTo = (width: number, height: number) =>
    act(async () => {
      const window = { ...WINDOW, width, height };
      Dimensions.set({ window, screen: window });
    });

  it('reports a view that stays in place and is no longer visible', async () => {
    const { onChange } = await mountSensor({ ...INSIDE, y: 700 });
    await advance(0);
    await resizeTo(800, 400);
    await advance(DEFAULT_INTERVAL);

    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it('reports a view that stays in place and becomes visible', async () => {
    const { onChange } = await mountSensor(BELOW);
    await advance(0);
    await resizeTo(400, 1000);
    await advance(DEFAULT_INTERVAL);

    expect(onChange.mock.calls).toEqual([[false], [true]]);
  });

  it('updates the percentage of a view that stays in place', async () => {
    const onPercentChange = jest.fn();
    await mountSensor({ ...INSIDE, y: 700 }, { onPercentChange });
    await advance(0);
    await resizeTo(400, 725);
    await advance(DEFAULT_INTERVAL);

    expect(onPercentChange.mock.calls).toEqual([[100], [25]]);
  });

  it('does not repeat an unchanged result', async () => {
    const onPercentChange = jest.fn();
    const { onChange } = await mountSensor(INSIDE, { onPercentChange });
    await advance(0);
    await resizeTo(800, 400);
    await advance(DEFAULT_INTERVAL * 5);

    expect(onChange.mock.calls).toEqual([[true]]);
    expect(onPercentChange.mock.calls).toEqual([[100]]);
  });

  it('uses a measurement from after the change', async () => {
    const { onChange, measure, moveTo } = await mountSensor(INSIDE);
    await advance(0);
    let resolve: MeasureCallback | undefined;
    measure.mockImplementationOnce((callback) => {
      resolve = callback;
    });
    await advance(DEFAULT_INTERVAL);
    await resizeTo(800, 50);
    // The pending measurement still has the position from before the change
    await act(async () => resolve!(0, 0, 200, 100, 0, 100));
    expect(onChange.mock.calls).toEqual([[true]]);

    moveTo({ ...INSIDE, y: 20 });
    await advance(DEFAULT_INTERVAL);
    expect(onChange.mock.calls).toEqual([[true]]);
  });

  it('checks again when the next measurement starts before the check', async () => {
    const { onChange, measure } = await mountSensor({ ...INSIDE, y: 700 });
    await advance(0);
    await resizeTo(800, 400);
    // Two intervals pass before React can render the first result
    let resolve: MeasureCallback | undefined;
    measure
      .mockImplementationOnce((callback) => callback(0, 0, 200, 100, 0, 700))
      .mockImplementationOnce((callback) => {
        resolve = callback;
      });
    await advance(DEFAULT_INTERVAL * 2);
    await act(async () => resolve!(0, 0, 200, 100, 0, 700));
    await advance(DEFAULT_INTERVAL);

    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it('applies a change that happened while the sensor was disabled', async () => {
    const { onChange, update } = await mountSensor({ ...INSIDE, y: 700 });
    await advance(0);
    await update({ disabled: true });
    await resizeTo(800, 400);
    await update({ disabled: false });
    await advance(DEFAULT_INTERVAL);

    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it('stays silent for a view that has no layout yet', async () => {
    const { onChange } = await mountSensor({ x: 0, y: 0, width: 0, height: 0 });
    await advance(DEFAULT_INTERVAL);
    await resizeTo(800, 400);
    await advance(DEFAULT_INTERVAL * 5);

    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('threshold', () => {
  it.each([
    ['top', { ...INSIDE, y: 750 }, { ...INSIDE, y: 751 }],
    ['bottom', { ...INSIDE, y: -50 }, { ...INSIDE, y: -51 }],
    ['left', { ...INSIDE, x: 350 }, { ...INSIDE, x: 351 }],
    ['right', { ...INSIDE, x: -150 }, { ...INSIDE, x: -151 }],
  ])('insets the %s edge of the view', async (edge, visible, hidden) => {
    const { onChange, moveTo } = await mountSensor(visible, {
      threshold: { [edge]: 50 },
    });
    await advance(0);
    moveTo(hidden);
    await advance(DEFAULT_INTERVAL);

    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it('is evaluated again when it changes', async () => {
    const { onChange, update } = await mountSensor({ ...INSIDE, y: 750 });
    await advance(0);
    await update({ threshold: { top: 100 } });

    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });
});

describe('onPercentChange', () => {
  it.each([
    ['fully visible', INSIDE, 100],
    ['half below', { ...INSIDE, y: 750 }, 50],
    ['a quarter visible in the corner', { ...INSIDE, x: 300, y: 750 }, 25],
    ['rounded', { x: 0, y: 799, width: 100, height: 3 }, 33],
    ['out of view', BELOW, 0],
  ])('reports a view that is %s', async (_name, rect, percent) => {
    const onPercentChange = jest.fn();
    await mountSensor(rect, { onPercentChange });
    await advance(0);

    expect(onPercentChange.mock.calls).toEqual([[percent]]);
  });

  it('fires only when the percentage changes', async () => {
    const onPercentChange = jest.fn();
    const { moveTo } = await mountSensor(INSIDE, { onPercentChange });
    await advance(0);
    moveTo({ ...INSIDE, y: 200 });
    await advance(DEFAULT_INTERVAL);
    expect(onPercentChange.mock.calls).toEqual([[100]]);

    moveTo({ ...INSIDE, y: 725 });
    await advance(DEFAULT_INTERVAL);
    moveTo(BELOW);
    await advance(DEFAULT_INTERVAL);
    expect(onPercentChange.mock.calls).toEqual([[100], [75], [0]]);
  });

  it('shrinks the viewport by the threshold', async () => {
    const onPercentChange = jest.fn();
    await mountSensor(INSIDE, { onPercentChange, threshold: { top: 150 } });
    await advance(0);

    expect(onPercentChange.mock.calls).toEqual([[50]]);
  });

  it('does not fire for a view without an area', async () => {
    const onPercentChange = jest.fn();
    const { onChange } = await mountSensor(
      { ...INSIDE, height: 0 },
      { onPercentChange }
    );
    await advance(0);

    expect(onPercentChange).not.toHaveBeenCalled();
    expect(onChange.mock.calls).toEqual([[true]]);
  });
});

describe('delay', () => {
  it('measures every 100 ms by default', async () => {
    const { measure } = await mountSensor(INSIDE);
    await advance(0);
    expect(measure).toHaveBeenCalledTimes(1);

    await advance(99);
    expect(measure).toHaveBeenCalledTimes(1);
    await advance(1);
    expect(measure).toHaveBeenCalledTimes(2);
  });

  it('sets the measurement interval', async () => {
    const { measure } = await mountSensor(INSIDE, { delay: 500 });
    await advance(0);
    await advance(499);
    expect(measure).toHaveBeenCalledTimes(1);
    await advance(1);
    expect(measure).toHaveBeenCalledTimes(2);
  });
});

describe('measuring', () => {
  it('waits for a pending measurement before starting another', async () => {
    const { measure, onChange } = await mountSensor(INSIDE);
    let resolve: MeasureCallback | undefined;
    measure.mockImplementation((callback) => {
      resolve = callback;
    });

    await advance(DEFAULT_INTERVAL * 5);
    expect(measure).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();

    await act(async () => resolve!(0, 0, 200, 100, 0, 100));
    expect(onChange.mock.calls).toEqual([[true]]);
    await advance(DEFAULT_INTERVAL);
    expect(measure).toHaveBeenCalledTimes(2);
  });

  it('applies a threshold that changes during a pending measurement', async () => {
    const { measure, onChange, update } = await mountSensor({
      ...INSIDE,
      y: 700,
    });
    await advance(0);
    let resolve: MeasureCallback | undefined;
    measure.mockImplementationOnce((callback) => {
      resolve = callback;
    });
    await advance(DEFAULT_INTERVAL);
    await update({ threshold: { top: 200 } });
    await act(async () => resolve!(0, 0, 200, 100, 0, 700));

    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it('ignores a measurement that resolves after unmount', async () => {
    const { measure, onChange, unmount } = await mountSensor(INSIDE);
    let resolve: MeasureCallback | undefined;
    measure.mockImplementation((callback) => {
      resolve = callback;
    });
    await advance(0);
    await unmount();
    await act(async () => resolve!(0, 0, 200, 100, 0, 100));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('stops after unmount', async () => {
    const setIntervalSpy = jest.spyOn(globalThis, 'setInterval');
    const clearIntervalSpy = jest.spyOn(globalThis, 'clearInterval');
    const { measure, unmount } = await mountSensor(INSIDE);
    await advance(0);
    await unmount();
    await advance(DEFAULT_INTERVAL * 5);

    expect(measure).toHaveBeenCalledTimes(1);
    expect(setIntervalSpy.mock.results.length).toBeGreaterThan(0);
    for (const { value } of setIntervalSpy.mock.results) {
      expect(clearIntervalSpy).toHaveBeenCalledWith(value);
    }
  });
});

describe('disabled', () => {
  it('neither measures nor reports', async () => {
    const onPercentChange = jest.fn();
    const { measure, onChange } = await mountSensor(INSIDE, {
      disabled: true,
      onPercentChange,
    });
    await advance(DEFAULT_INTERVAL * 5);

    expect(measure).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(onPercentChange).not.toHaveBeenCalled();
  });

  it('can be toggled', async () => {
    const { measure, onChange, moveTo, update } = await mountSensor(INSIDE);
    await advance(0);

    await update({ disabled: true });
    measure.mockClear();
    moveTo(BELOW);
    await advance(DEFAULT_INTERVAL * 5);
    expect(measure).not.toHaveBeenCalled();
    expect(onChange.mock.calls).toEqual([[true]]);

    await update({ disabled: false });
    await advance(DEFAULT_INTERVAL);
    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });
});

describe('triggerOnce', () => {
  it('stays armed until the view becomes visible', async () => {
    const { onChange, moveTo } = await mountSensor(BELOW, {
      triggerOnce: true,
    });
    await advance(DEFAULT_INTERVAL);
    moveTo(INSIDE);
    await advance(DEFAULT_INTERVAL);

    expect(onChange.mock.calls).toEqual([[false], [true]]);
  });
});

describe('onPositionChange', () => {
  // WINDOW is 400 x 800
  it.each<[string, Rect, { x: number; y: number }]>([
    [
      'the middle',
      { x: 100, y: 350, width: 200, height: 100 },
      { x: 0.5, y: 0.5 },
    ],
    [
      'the top left corner',
      { x: -100, y: -50, width: 200, height: 100 },
      { x: 0, y: 0 },
    ],
    [
      'the bottom right corner',
      { x: 300, y: 750, width: 200, height: 100 },
      { x: 1, y: 1 },
    ],
    [
      'past the top edge',
      { x: 100, y: -90, width: 200, height: 100 },
      { x: 0.5, y: -0.05 },
    ],
  ])('reports a view centred on %s', async (_name, rect, expected) => {
    const onPositionChange = jest.fn();
    await mountSensor(rect, { onPositionChange });
    await advance(0);
    expect(onPositionChange.mock.calls).toEqual([[expected]]);
  });

  it('measures inside the threshold', async () => {
    const onPositionChange = jest.fn();
    await mountSensor(
      { x: 100, y: 400, width: 200, height: 100 },
      { onPositionChange, threshold: { top: 100 } }
    );
    await advance(0);
    expect(onPositionChange.mock.calls).toEqual([[{ x: 0.5, y: 0.5 }]]);
  });

  it('fires only when the position changes', async () => {
    const onPositionChange = jest.fn();
    const { moveTo } = await mountSensor(INSIDE, { onPositionChange });
    await advance(DEFAULT_INTERVAL * 5);
    expect(onPositionChange).toHaveBeenCalledTimes(1);
    moveTo({ ...INSIDE, y: 300 });
    await advance(DEFAULT_INTERVAL * 5);
    expect(onPositionChange).toHaveBeenCalledTimes(2);
  });

  it('does not fire while hidden and fires again on return to the same place', async () => {
    const onPositionChange = jest.fn();
    const { moveTo } = await mountSensor(INSIDE, { onPositionChange });
    await advance(0);
    moveTo(BELOW);
    await advance(DEFAULT_INTERVAL);
    expect(onPositionChange).toHaveBeenCalledTimes(1);
    moveTo(INSIDE);
    await advance(DEFAULT_INTERVAL);
    expect(onPositionChange).toHaveBeenCalledTimes(2);
  });

  it('does not fire when the threshold leaves no viewport', async () => {
    const onPositionChange = jest.fn();
    const { onChange } = await mountSensor(
      { x: 100, y: 350, width: 200, height: 100 },
      { onPositionChange, threshold: { top: 400, bottom: 400 } }
    );
    await advance(DEFAULT_INTERVAL * 5);
    expect(onChange.mock.calls).toEqual([[true]]);
    expect(onPositionChange).not.toHaveBeenCalled();
  });

  it('reports a view that stays in place when the window changes', async () => {
    const onPositionChange = jest.fn();
    await mountSensor(
      { x: 100, y: 350, width: 200, height: 100 },
      { onPositionChange }
    );
    await advance(0);
    const window = { ...WINDOW, width: 800, height: 400 };
    await act(async () => {
      Dimensions.set({ window, screen: window });
    });
    await advance(DEFAULT_INTERVAL);

    expect(onPositionChange.mock.calls).toEqual([
      [{ x: 0.5, y: 0.5 }],
      [{ x: 0.25, y: 1 }],
    ]);
  });

  it('does not repeat the position for a new callback', async () => {
    const first = jest.fn();
    const second = jest.fn();
    const { moveTo, update } = await mountSensor(INSIDE, {
      onPositionChange: first,
    });
    await advance(0);
    await update({ onPositionChange: second });
    await advance(DEFAULT_INTERVAL);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();

    moveTo({ ...INSIDE, y: 300 });
    await advance(DEFAULT_INTERVAL);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('reports to a callback that is added after mounting', async () => {
    const onPositionChange = jest.fn();
    const { update } = await mountSensor(INSIDE);
    await advance(DEFAULT_INTERVAL);
    await update({ onPositionChange });
    await advance(DEFAULT_INTERVAL);

    expect(onPositionChange).toHaveBeenCalledTimes(1);
  });

  it('settles when the callback updates the state of the parent', async () => {
    const ref = createRef<VisibilitySensorRef>();
    let renders = 0;
    const Parent = () => {
      const [, setPosition] = useState({ x: 0, y: 0 });
      renders++;
      return (
        <VisibilitySensor
          ref={ref}
          threshold={{ top: 10 }}
          onChange={() => {}}
          onPositionChange={(position) => setPosition({ ...position })}
        />
      );
    };
    await render(<Parent />);
    Object.assign(ref.current!.getInnerRef()!, {
      measure: (callback: MeasureCallback) => callback(0, 0, 200, 100, 0, 100),
    });
    await advance(DEFAULT_INTERVAL);
    const settled = renders;
    await advance(DEFAULT_INTERVAL * 20);

    expect(renders).toBe(settled);
  });

  it('does not fire when the view cannot be measured', async () => {
    const onPositionChange = jest.fn();
    const { measure } = await mountSensor(INSIDE, { onPositionChange });
    measure.mockImplementation((callback) =>
      (callback as unknown as () => void)()
    );
    await advance(DEFAULT_INTERVAL * 5);

    expect(onPositionChange).not.toHaveBeenCalled();
  });
});
