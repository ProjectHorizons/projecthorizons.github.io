---
title: Players and villagers
description: Give items and Bells, and ask what villagers remember.
---

The samples here go inside a hook or `game.onFrame`. While the game starts there is no save, and `acnh.me()` is nil.

## Residents

`acnh.me()` is who plays here. `acnh.players()` is everyone who lives on the island, and `acnh.resident(0)` the first of them.

```lua
local me = acnh.me()

if me then
    me:give("DreamGlold", 30) -- in stacks
    me:addBells(-500)
    print(me:miles())
end
```

`give`, `addBells`, `addMiles` and the others return the amount that was added or taken. With full pockets, `give` returns fewer than you asked for.

## The player in the world

`acnh.player()` is the same person as an actor: where they stand, what they hold, what they are doing.

```lua
local player = acnh.player()

if player and player.body then
    print(player.body.position)
    player:hold(nil) -- puts the tool away
end
```

## Villagers

```lua
acnh.types.PocketMenuSeq.enterAppear:after(function()
    local me = acnh.me()
    if not me then
        return
    end
    for _, villager in acnh.villagers() do
        if villager:memory(me, "TalkCountToday") == 0 then
            print(`{villager.name} has not been talked to today`)
        end
    end
end)
```

A villager has an `id`, such as `"cat23"`, and a `name` in the game's language. `villager:actor()` is where they are now, nil when they are nowhere near.

`villager:friendship(player)` is 0 to 255 and starts at 25. `addFriendship` changes it the way a gift does.

## What the game remembers

The game keeps thousands of numbers by name. Each kind has a table with the names in its `Key` column:

| Of | Read and write with | Names |
|---|---|---|
| A player | `me:flag`, `me:setFlag` | [EventFlagsPlayerParam](/reference/tables/eventflagsplayerparam/) |
| The island | `acnh.flag`, `acnh.setFlag` | [EventFlagsLandParam](/reference/tables/eventflagslandparam/) |
| A villager | `villager:flag`, `villager:setFlag` | [EventFlagsNpcSaveParam](/reference/tables/eventflagsnpcsaveparam/) |
| A villager, of one player | `villager:memory`, `villager:setMemory` | [EventFlagsNpcMemoryParam](/reference/tables/eventflagsnpcmemoryparam/) |

A number goes up to the `MaxValue` of its row.

## Everyone around, each frame

`acnh.actors("NpcActor")` looks at every actor there is, which is too slow for each frame. `acnh.watch` keeps the list for you:

```lua
local npcs = acnh.watch("NpcActor")

game.onFrame(function()
    overlay.window("Nearby", function()
        for _, npc in npcs() do
            overlay.text(tostring(npc.body.position))
        end
    end)
end)
```
