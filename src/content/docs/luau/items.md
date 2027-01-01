---
title: Items on the island
description: Drop, place, hang and pick up items where the player is.
---

These work where the player is: on the island, or in a room of a house. The samples go inside a hook or `game.onFrame`, because the world isn't loaded while the game starts.

## What an item is

Wherever a function takes an item, give it a `UniqueID` or a `Label` from the table [ItemParam](/reference/tables/itemparam/), or one you made. [Find a name](/luau/find-names/#an-item) shows how to look one up.

```lua
local item = acnh.item("DreamGlold", 10)

if item then
    print(item:name())
end
```

`acnh.recipe` takes the same and gives the card of its DIY recipe, or nil when it has none.

An item from `acnh.item` is gone when your hook or frame function ends, so keep its `UniqueID` instead. For an item the game doesn't have, `acnh.item` gives nil and the other functions fail.

## On the ground

```lua
local player = acnh.player()

if player and player.body and not acnh.dropItem("DreamGlold", player.body.position) then
    print("no room")
end
```

`dropItem` is for everything except furniture, and `placeFurniture` is for furniture. A piece that can go on a table goes on top of one when you place it there. Both show at once, and both return false when the space is taken.

`acnh.itemAt(position)` is what is on the ground, and as a second value what is on top of it. To take something away, use `pickupItem`, or `removeFurniture` for furniture. Each returns a copy of what it took.

:::caution
`pickupItem` also takes what grows or is built at that position.
:::

## On a wall

```lua
acnh.hangItem(1234, "back", 4, 2) -- the UniqueID of something that hangs on a wall
```

The walls are `"back"`, `"left"` and `"right"`. The third value is the cell along the wall, 0 to 19. The last is the row, from 0 at the top to 7 at the floor.

`hangItem` doesn't check for windows and doorways, so keep clear of them.

## Change every item of a kind

The tables are the game's own, so a change holds for every item until the game closes. A table is nil until the game has loaded it:

```lua
local tables = require("@acnh/tables")

local changed = false

game.onFrame(function()
    if changed or not tables.ItemParam then
        return
    end
    changed = true
    local row = tables.ItemParam:find("Label", "DreamGlold")
    if row then
        row.Price = 1
    end
end)
```
