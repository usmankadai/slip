# ResizeHandle

## Contract

- **Use for** the edge of a docked panel the planner may make wider or narrower: the assistant's side panel.
- **Do not use for** a split between two halves of one screen, or anything whose size the layout should decide.
- **Props:** `label`, `value`, `min`, `max`, `onChange`, `grows` (`left` for a panel at the right), `onDragging`.
- **Rules:**
  - It is a `separator` with its value, so a screen reader says the width, and it is in the tab order.
  - Arrows move it 16px, with Shift 64px; Home and End go to the narrowest and widest. Dragging works with mouse, pen and touch.
  - The caller clamps nothing itself: `onChange` is only ever given a width between `min` and `max`.
  - The line thickens in the accent while caught, hovered or focused: the accent is for what is selected or focused.
  - Pause any transition on the panel while `onDragging` is true, so the edge stays under the pointer.

## Correct

```tsx
<ResizeHandle
  label="Resize the assistant's panel"
  value={width}
  min={320}
  max={720}
  grows="left"
  onChange={setWidth}
  onDragging={setDragging}
/>
```

## Incorrect

```tsx
<div onMouseDown={startDrag} style={{ cursor: 'col-resize' }} /> // no keyboard, no name, no value
```
