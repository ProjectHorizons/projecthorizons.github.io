---
title: The game's pages
description: Add buttons, panes and map marks to what the game already has.
---

[Find a name](/luau/find-names/) shows how to get the name of a page's class, and the [reference](/reference/ui/) has all of `@acnh/ui`.

## When a page opens

```lua
local ui = require("@acnh/ui")

ui.pages.PocketMenuPage.onBuilt(function(page)
    page:onReady(function(sequence)
        print(page.class, sequence:state())
    end)

    page:key("zr", "Sort", function()
        print("sort the pockets")
    end)
end)
```

Call `onBuilt` while the mod loads. Use the page's sequence and lists from `onReady` on.

`page.panes.L_BtnBag_00` is a control of the page as its own class, and [each page's class](/reference/classes/#pages) lists its panes. `page:key` gives a job to a button the page doesn't use, with its text in the bar at the bottom.

## Commands for an item

```lua
ui.onCommands("PocketMenuSeq", function(menu, commands)
    commands:remove("PutUnitIcon") -- drop it
    return nil
end)
```

Your function runs before the menu shows what can be done with an item. With nil, what is left in `commands` shows. Return a command to do it at once, or `false` to show nothing.

## Marks on the map

```lua
local acnh = require("@acnh")

local npcs = acnh.watch("NpcActor")

ui.onMap(function(corner)
    local marks = {}
    for _, npc in npcs() do
        table.insert(marks, { position = npc.body.position, color = { 58, 123, 213 } })
    end
    return marks
end)
```

`corner` is true for the small map and false for the phone's. Instead of a `color`, a mark can have a `texture` and its `size`.

## Change a layout

```lua
ui.onLayout("LMapMini", function(layout)
    local pin = layout:copy("L_MapIconPlayer_00", "L_MyPin_00")
    pin.visible = false
end)
```

This runs before the game first makes the layout. Every page with that layout then has the new pane, under its name.

## Textures

`ui.texture("Layout_NpcIcon_cat23")` is the picture in that file of `Model/`. It is nil while it loads, so ask again next frame. `ui.borrow` is for when you show many: it unloads one after you `:drop()` it.
