---
title: Find a name
description: Find the class of a menu, the label of an item and what an event is called.
---

The game's classes, items and events go by the game's own names. These print the one you are looking for.

## The menu that opens

```lua
local ui = require("@acnh/ui")

ui.onSequence(function(sequence)
    print(sequence) -- PocketMenuSeq 0x5047673488
end)
```

Open the menu in the game and read its name in the [log](/luau/first-mod/#debug-it). Then look it up in the [class list](/reference/classes/#sequences) to see its states and functions. One that prints `SequenceBase` isn't in the list yet.

## An item

Each item has a number, its `UniqueID`, and a name inside the game, its `Label`. This prints both for every item with "gold" in its name when you open your pockets:

```lua
local acnh = require("@acnh")
local tables = require("@acnh/tables")

acnh.types.PocketMenuSeq.enterAppear:after(function()
    for _, row in assert(tables.ItemParam) do
        local item = acnh.item(row.UniqueID)
        local name = item and item:name() or ""
        if name:lower():find("gold") then
            print(row.UniqueID, row.Label, name)
        end
    end
end)
```

Names are in the language the game runs in.

## The place you are in

`acnh.stage()` is its name, such as `"MarketSmall"`.

## An event and its parameters

When you know the [action](/reference/events/), this prints what it was given:

```lua
acnh.actions.ShopBuyDone.start:after(function(action)
    local params = action.params
    for i = 0, action.paramCount - 1 do
        local param = params and params[i]
        if param then
            print(param.name:text())
        end
    end
end)
```

`action:get(name)` is the value of one of them.

## The class of an object

Objects often come as a class they are based on. `acnh.cast(object)` gives the same object as its own class.
