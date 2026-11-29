# IconButton

## Contract

- **Use for** a round button whose meaning is plain from where it sits: sending the assistant's question, and stopping an answer that is being written.
- **Do not use for** an action that needs its words to be understood (`Button`), or a row of tools: an icon alone is a guess for anything less obvious than send or stop.
- **Props:** `icon` (`send` or `stop`), `label`, `variant` (`primary` or `default`), and the usual button props.
- **Rules:**
  - `label` is required: it is the button's name for a screen reader and its tooltip, since nothing is written on it.
  - `primary` is filled with the accent, so there is at most one on a screen region: the main action.
  - Disabled is fainter but keeps its shape and place, so the planner sees where it will be.
  - The icons are drawn inline. No icon font and nothing fetched.

## Correct

```tsx
<IconButton icon="send" label="Send question" type="submit" disabled={!draft.trim()} />
<IconButton icon="stop" label="Stop the answer" variant="default" onClick={stop} />
```

## Incorrect

```tsx
<IconButton icon="send" label="" /> // no name: a screen reader announces only "button"
```
