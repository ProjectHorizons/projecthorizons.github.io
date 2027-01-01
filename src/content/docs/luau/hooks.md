---
title: Hooks and types
description: Run your code when the game runs its own, and read its memory by name.
---

`acnh.types` has more than 1500 of the game's classes. The [class list](/reference/classes/) has their fields, functions and states. To learn which class a menu is, see [Find a name](/luau/find-names/).

## Run with the game

```lua
local types = require("@acnh").types

types.DayChange.apply:after(function(change)
    if change.days > 0 then
        print(`{change.days} days since the last time`)
    end
end)
```

| Hook | Your function gets | What it returns |
|---|---|---|
| `:before(f)` | The arguments | Nothing |
| `:after(f)` | The arguments, then the result | Another result, or nil to keep it |
| `:replace(f)` | `original`, then the arguments | The result |
| `:during(scope, f)` | The arguments | What the scope is while the function runs |

Set hooks while the mod loads, outside any function. If your function fails in a `:replace`, the original runs.

## States

Players, menus and lists go from state to state. Each state has functions you can hook:

```lua
types.PocketMenuSeq.enterPlay:after(function(menu)
    print(menu:state()) -- "play"
end)
```

`enter` runs once, `update` runs every frame and `exit` runs on the way out. `menu:changeState("idle")` goes to another state.

## Fields

The objects your hooks get are views: each stands for one object of the game. Its fields read and write the game's memory, and its functions call the game.

```lua
local acnh = require("@acnh")

types.PocketMenuSeq.enterAppear:after(function()
    local land = acnh.land()
    if land then
        print(land.LandId.Name.TownName.Buffer)
    end
end)
```

Arrays of the game count from 0, while Luau's tables count from 1. Two views of the same object are equal with `==`, but they are different keys in a table. Use `acnh.store()` for a table by the game's objects.

`acnh.cast(object)` gives a control, page or sequence as its own class, and `acnh.is(object, "NpcActor")` says whether it is of one.

## What the game's events do

Conversations and ceremonies run actions and ask queries. [Each has a name](/reference/events/):

```lua
acnh.actions.ShopBuyDone.start:after(function(action)
    print("bought something")
end)
```

## Share a value between hooks

A scope holds a value only while a function runs, and only on its thread:

```lua
local paying = game.scope()

types.ShopBuyTailorSeq.checkOut:during(paying, function(shop)
    return true
end)

types.Wallet.total:after(function(player, bells)
    return if paying:get() then bells + types.Savings.total(player) else nil
end)
```

At the tailor's checkout, the wallet's total includes the bank. Everywhere else it stays the same.

Use a scope for this and not a variable: the game builds its pages on other threads, and one of them can run your hook while the checkout is still going.

## Classes of your own

When you find a field that isn't in the types, add it:

```lua
local types = require("@acnh").define({
    CharaMakeSeq = { fields = { flags320 = "0x320 u8" } },
})
```

The comment at the top of [struct.luau](https://github.com/ProjectHorizons/Horizons/blob/main/modkit/lib/struct.luau) lists everything a definition can have.
