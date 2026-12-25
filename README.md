# @futurejj/react-native-visibility-sensor

🔍 Component visibility sensor wrapper to sense whether or not a component is in viewport with configurable inset thresholds & percent visibility callback. 

[![npm version](https://img.shields.io/npm/v/%40futurejj%2Freact-native-visibility-sensor)](https://badge.fury.io/js/%40futurejj%2Freact-native-visibility-sensor) [![License](https://img.shields.io/github/license/JairajJangle/react-native-visibility-sensor)](https://github.com/JairajJangle/react-native-visibility-sensor/blob/main/LICENSE) [![Workflow Status](https://github.com/JairajJangle/react-native-visibility-sensor/actions/workflows/ci.yml/badge.svg)](https://github.com/JairajJangle/react-native-visibility-sensor/actions/workflows/ci.yml)  ![Android](https://img.shields.io/badge/-Android-555555?logo=android&logoColor=3DDC84) ![iOS](https://img.shields.io/badge/-iOS-555555?logo=apple&logoColor=white) ![Web](https://img.shields.io/badge/-Web-555555?logo=google-chrome&logoColor=0096FF) [![GitHub issues](https://img.shields.io/github/issues/JairajJangle/react-native-visibility-sensor)](https://github.com/JairajJangle/react-native-visibility-sensor/issues?q=is%3Aopen+is%3Aissue) ![TS](https://img.shields.io/badge/TypeScript-strict_💪-blue) [![Expo Snack 1](https://img.shields.io/badge/Expo%20Snack-555555?style=flat&logo=expo&logoColor=white)](https://snack.expo.dev/@futurejj/react-native-visibility-sensor-example) [![Expo Snack 2](https://img.shields.io/badge/Expo%20Snack-555555?style=flat&logo=expo&logoColor=white)](https://snack.expo.dev/@futurejj/react-native-visibility-sensor-nested-scrollview)  ![NPM Downloads](https://img.shields.io/npm/dm/%40futurejj%2Freact-native-visibility-sensor) ![npm bundle size](https://img.shields.io/bundlephobia/minzip/%40futurejj%2Freact-native-visibility-sensor) [![Sponsor](https://img.shields.io/badge/Sponsor-GitHub-ea4aaa?style=flat&logo=github-sponsors)](https://github.com/sponsors/JairajJangle)

<div align="center">
  <img src="https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExOXN4ZWs5ejdiYmZ5Zm5xaWw5YXZ5OGYwMmczcnFneXNiYW5hcDh6cCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/gEbrrDtgnoq6Fs8FNq/giphy.gif" alt="Visibility Sensor demo" style="border: 1px solid gray;" />
  <img src="https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExdWJocG1idG5jODRmM20xdzd0a3Zlb25rdjIxZWRrdzhreHJpOWd2aiZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/ITFXieDSZ0lWaFcrwC/giphy.gif" alt="Visibility Sensor nested scroll view demo" style="border: 1px solid gray; margin-left: 40px;" />
</div>


## Use Cases

- **Lazy Loading**: Load images/content only when visible to optimize performance in feeds, galleries, charts or webviews.
- **Scroll Animations**: Trigger animations (e.g., fade-ins, slides) for components entering the viewport.
- **Analytics Tracking**: Log impressions for ads/banners when visible for a set duration or percentage.
- **Dynamic UI & Optimization**: Pause/resume videos, cleanup out of screen components or timers based on component visibility in feeds or carousels.

## Installation

Using yarn 

```sh
yarn add @futurejj/react-native-visibility-sensor
```

using npm:

```sh
npm install @futurejj/react-native-visibility-sensor
```


## Usage

```tsx
import React, { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { VisibilitySensor } from '@futurejj/react-native-visibility-sensor';

export default function VisibilitySensorExample() {
  const [isVisible, setIsVisible] = useState(false);
  const [percentVisible, setPercentVisible] = useState<number>(0);

  return (
    <ScrollView>
      <VisibilitySensor
        onChange={setIsVisible}
        onPercentChange={setPercentVisible} // optional callback for % change
        threshold={{ top: 100, bottom: 100 }}
        style={[styles.item, { backgroundColor: isVisible ? 'green' : 'red' }]}>
          
        {/* Visibility state */}
        <Text>This View is currently visible? {isVisible ? 'yes' : 'no'}</Text>

        {/* Percent visibility state */}
        <Text>{`Percent visible: ${percentVisible}%`}</Text>
      </VisibilitySensor>
    </ScrollView>
  );
}
```
### Properties

`VisibilitySensorProps` extends `ViewProps` from React Native, which includes common properties for all views, such as `style`, `onLayout`, etc. 

| Property           | Type                                                                          | Required | Description                                                                  |
| ------------------ | ----------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------- |
| `onChange`         | `(visible: boolean) => void`                                                  | Yes      | Callback function that fires when visibility changes.                        |
| `onPercentChange`  | `(percentVisible: number) => void`                                            | No       | Callback function that fires when visibility % changes.                      |
| `onPositionChange` | `(position: `[VisibilitySensorPosition](#visibilitysensorposition)`) => void` | No       | Callback function that fires when the position of a visible sensor changes.  |
| `disabled`         | `boolean`                                                                     | No       | If `true`, disables the sensor.                                              |
| `triggerOnce`      | `boolean`                                                                     | No       | If `true`, the sensor will only trigger once.                                |
| `delay`            | `number` or `undefined`                                                       | No       | The delay in milliseconds before the sensor triggers.                        |
| `threshold`        | [VisibilitySensorThreshold](#visibilitysensorthreshold)                       | No       | Defines the part of the view that must be visible for the sensor to trigger. |

Additionally, all properties from `ViewProps` are also applicable. 

---

### VisibilitySensorThreshold

| Property | Type     | Required | Description                                |
| -------- | -------- | -------- | ------------------------------------------ |
| `top`    | `number` | No       | The top threshold value for visibility.    |
| `bottom` | `number` | No       | The bottom threshold value for visibility. |
| `left`   | `number` | No       | The left threshold value for visibility.   |
| `right`  | `number` | No       | The right threshold value for visibility.  |

### VisibilitySensorPosition

The centre of the sensor inside the window, after subtracting the `threshold`. A value is below `0` or above `1` when the centre is outside but a part of the sensor is still visible.

| Property | Type     | Description                                                |
| -------- | -------- | ---------------------------------------------------------- |
| `x`      | `number` | `0` is the left edge, `0.5` the middle, `1` the right edge |
| `y`      | `number` | `0` is the top edge, `0.5` the middle, `1` the bottom edge |

---

## Finding the most central item

`onPositionChange` reports where each visible item is. The item whose `y` is closest to `0.5` is the most central one (use `x` for horizontal lists). This works together with `onChange`, so every item still reports its own visibility.

```tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Text } from 'react-native';
import { VisibilitySensor } from '@futurejj/react-native-visibility-sensor';

const DATA = Array.from({ length: 30 }, (_, index) => `Item ${index + 1}`);

type ItemProps = {
  id: string;
  active: boolean;
  report: (id: string, distance?: number) => void;
};

function Item({ id, active, report }: ItemProps) {
  // Forget the item when the list removes it
  useEffect(() => () => report(id), [id, report]);

  return (
    <VisibilitySensor
      onChange={(visible) => {
        if (!visible) report(id);
      }}
      onPositionChange={({ y }) => report(id, Math.abs(y - 0.5))}
      style={{ height: 200, backgroundColor: active ? 'gold' : 'white' }}>
      <Text>{id}</Text>
    </VisibilitySensor>
  );
}

export default function MostCentralItemExample() {
  const distances = useRef(new Map<string, number>());
  const [activeId, setActiveId] = useState<string>();

  // useCallback keeps the function stable, so items are only forgotten when they are removed
  const report = useCallback((id: string, distance?: number) => {
    if (distance === undefined) {
      distances.current.delete(id);
    } else {
      distances.current.set(id, distance);
    }

    const [closest] = [...distances.current].sort((a, b) => a[1] - b[1]);
    setActiveId(closest?.[0]); // renders only when the active item changes
  }, []);

  return (
    <FlatList
      data={DATA}
      extraData={activeId}
      keyExtractor={(id) => id}
      renderItem={({ item }) => (
        <Item id={item} active={item === activeId} report={report} />
      )}
    />
  );
}
```

`onPositionChange` can fire on every measurement while the user scrolls (every 100 ms by default, see `delay`), so avoid updating state on each call.

---

## Notes 

1. ⚠️ On Android with the old React Native architecture, a sensor without its own styles can always be reported as not visible. Set `collapsable={false}` on the `VisibilitySensor` to fix it. Details: https://github.com/JairajJangle/react-native-visibility-sensor/pull/1#issuecomment-2251569005

## Contributing

See the [contributing guide](CONTRIBUTING.md) to learn how to contribute to the repository and the development workflow.

## License

MIT

## Support the project

<p align="center" valign="center">
  <a href="https://liberapay.com/FutureJJ/donate">
    <img src="https://liberapay.com/assets/widgets/donate.svg" alt="LiberPay_Donation_Button" height="50" > 
  </a>
  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <a href=".github/assets/Jairaj_Jangle_Google_Pay_UPI_QR_Code.jpg">
    <img src=".github/assets/upi.png" alt="Paypal_Donation_Button" height="50" >
  </a>
  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://www.paypal.com/paypalme/jairajjangle001/usd">
    <img src=".github/assets/paypal_donate.png" alt="Paypal_Donation_Button" height="50" >
  </a>
</p>


## ❤️ Thanks to 

- Module built using [create-react-native-library](https://github.com/callstack/react-native-builder-bob)
- Forked & detached from: [react-native-component-inview](https://github.com/changey/react-native-component-inview) & [@se09deluca/react-native-component-inview](https://github.com/se09deluca/react-native-component-inview)
- Pokemon image source: [PokémonDB](https://pokemondb.net/)
- Readme is edited using [Typora](https://typora.io/)

---
