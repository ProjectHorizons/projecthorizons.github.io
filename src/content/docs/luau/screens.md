---
title: Your own screens
description: Make panels, buttons, lists and questions of your own.
---

`@acnh/screen` opens a screen with only what you put in it: over the game, over one of its pages or over another screen. The [reference](/reference/screen/) has every part and its options.

## A panel with a button

```lua
local acnh = require("@acnh")
local screen = require("@acnh/screen")

local count = 0

local mine = screen.new({
    keys = { x = { "Reset", function() count = 0 end } },
    build = function(root)
        root:rect({ width = 1920, height = 1080, color = { 0, 0, 0 }, alpha = 0.5 })
        local panel = root:panel({ width = 900, height = 600, radius = 48, color = { 255, 250, 230 } })
        local column = panel:column({ width = 800, gap = 24 })
        column:text(function() return `{count} of 10` end, { size = 64 })
        column:button({ text = "More", onPress = function() count = math.min(count + 1, 10) end })
    end,
})

acnh.types.PocketMenuSeq.enterDisappear:after(function()
    mine:open()
end)
```

This screen opens when you close your pockets. `build` runs each time the screen opens. `root` is 1920 by 1080 with 0, 0 in its middle, and up is more.

Almost any value can be a function. It is asked again each frame, which is how the text above follows `count`.

## Where things go

`column`, `row` and `grid` place what is in them, so you rarely need `x` and `y`. A `scroll` is a column that is cut to its height and follows the cursor.

A component is a function that adds to a node:

```lua
local function bar(parent, width, get)
    parent:progress(get, { width = width, height = 30, color = { 120, 190, 90 }, back = { 220, 210, 190 } })
end
```

## Buttons for a value

`toggle`, `choice`, `number`, `slider` and `input` each take a text, a function that gets the value and one that sets it:

```lua
column:toggle("Music", function() return on end, function(value) on = value end)
column:slider("Volume", function() return volume end, function(value) volume = value end, { min = 0, max = 10 })
```

## Long lists

A `list` can have any length, because only the cells on the screen exist. Cells are used again as the list scrolls, so read the item through `index()`:

```lua
column:list({
    width = 1240, height = 560, columns = 8, rowHeight = 130,
    count = function() return #found end,
    cell = function(cell, index)
        cell:panel({ width = 130, height = 130, radius = 24 }):image({
            width = 110, texture = function() return found[index()]:icon() end,
        })
    end,
    onPress = function(index) print(found[index]:name()) end,
})
```

## Another view in the same screen

```lua
mine:go(function(root)
    root:text("B comes back", { size = 64 })
end, "About")
```

## Ask the player

```lua
screen.confirm({ text = "Sell everything?" }, function(yes)
    if yes then sell() end
end)

screen.prompt({ letters = 10 }, function(name)
    if name then print(name) end
end)

screen.toast("Sold", 2)
```

`screen.choose` asks with answers of your own. When the player presses B, `done` gets nil.

## A screen that takes no buttons

With `passive = true` a screen stays over the game and takes no buttons, as a clock would. With `hold = false` the player can still walk while it is open.
