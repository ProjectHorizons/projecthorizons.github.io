---
title: Phone apps
description: Add an app to the NookPhone, in its own screen or over it.
---

`phone.app` adds an app after the game's own. The [reference](/reference/phone/) has all of its options.

## In the phone's screen

```lua
local phone = require("@acnh/phone")

local count = 0

phone.app({
    name = "Counter",
    color = { 120, 110, 220 },
    page = function(column, made)
        column:text(function() return tostring(count) end, { size = 64 })
        local row = column:row({ gap = 12 })
        row:button({ text = "Less", onPress = function() count -= 1 end })
        row:button({ text = "More", onPress = function() count += 1 end })
        column:button({ text = "About", onPress = function()
            made:go(function(other) other:text("Counts things", { wrap = true }) end, "About")
        end })
    end,
})
```

`column` is a scroll as wide as the phone. It takes [the same parts as a screen](/luau/screens/).

## Over the phone

With `open` the app shows a screen of yours, and B comes back to the phone:

```lua
phone.app({
    name = "Counter",
    icon = "Layout_Counter",
    open = function(page) mine:open(page) end,
})
```

`phone.close()` puts the phone away.

## The icon

`icon` is the name of a file in `Model/`, without `.Nin_NX_NVN.zs`. Your mod can bring its own in `romfs/Model/`. [icon.py](https://github.com/ProjectHorizons/Horizons/blob/main/modkit/tools/icon.py) makes one from a picture.
