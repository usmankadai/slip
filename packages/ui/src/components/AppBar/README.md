# AppBar

## Contract

- **Use for** the frame of the app once two updates are open: the mark, the project and the pair, the screens as tabs, and the activity log and Ask at the right (exploration 13, option A).
- **Do not use for** switching what one panel shows (`TabBar`), or on the import screen, where no pair is open yet.
- **Props:** `project`, `pair` (the two updates in words), `screens` (`id`, `label`), `current` (a screen id, or null), `onScreen`, `path` (`from`, `onBack`, `here`, for what is open that is not a screen), `actions`, `onChangeFiles`.
- **Rules:**
  - One line. A trace or the activity log is not a screen of its own: `current` is null and `path` says where it was opened from, which is the way back.
  - The screen open has `aria-current="page"`, heavier text and the accent rule beneath it. Never colour alone.
  - At most one filled button in `actions`, and it is Ask. The rest are quiet links.
  - The screens are buttons in a `nav` named Screens, in the order of the flow: Summary, Changes, Health, Finish update.
  - The project and the pair come from the files and are rendered as text.

## Correct

```tsx
<AppBar
  project="RAIL-10000"
  pair="20 January 2027 against 23 December 2026"
  screens={SCREENS}
  current={trace ? null : screen}
  onScreen={show}
  path={trace ? { from: 'Summary', onBack: closeTrace, here: 'Trace of Project completion' } : null}
  actions={
    <Button variant="primary" onClick={ask}>
      Ask
    </Button>
  }
/>
```

## Incorrect

```tsx
<header>
  <h1>RAIL-10000</h1>
  <Button onClick={back}>Back to summary</Button> // the bar already has the screens
</header>
```
