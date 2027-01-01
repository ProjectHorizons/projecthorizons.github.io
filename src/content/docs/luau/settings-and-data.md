---
title: Settings and saved data
description: Let players change your mod, and keep things with their island.
---

## Settings

`game.settings` adds your mod's settings to the **Mods** page of the settings screen (<kbd>F1</kbd>). The launcher shows them too, once the mod has run.

```lua
local settings = game.settings({
    "Swimming", -- a heading
    { "swim", true, name = "Swim without A", info = "The stick is enough" },
    { "speed", 2, min = 1, max = 5, step = 0.5 },
    { "mode", "calm", options = { "calm", "wild" } },
})
```

The first value is the setting's id and the second is what it starts as. `settings.speed` is always what the player chose, so read it at the moment you need it:

```lua
acnh.types.PocketMenuSeq.enterAppear:after(function()
    if settings.swim then
        print(settings.speed)
    end
end)
```

A hook stays for as long as the mod runs, so one that depends on a setting asks for it each time.

## Data that belongs to the island

`game.data` is a table that is kept with the save.

```lua
acnh.types.PocketMenuSeq.enterAppear:after(function()
    game.data.opened = (game.data.opened or 0) + 1
end)
```

It is written when the game saves, and only then. If a player closes the game without saving, your data goes back with the island.

It holds strings, numbers, booleans and tables of them. The keys are strings, or 1 to n.

## Data that is gone when the game closes

`acnh.store()` is a table with the game's objects as keys. Use it for what you remember of an actor:

```lua
local state = acnh.store()

game.onFrame(function()
    local player = acnh.player()
    if player and not state[player] then
        state[player] = { jumps = 0 }
    end
end)
```

Another actor that later takes the same place in memory has nothing there.

`game.keep` holds a value while you work on a mod, so it is still there after the mod loads again:

```lua
local files = game.keep("files", {})
```
