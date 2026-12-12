# Secret Santa Lottery (SSL)

Santa the bartender takes the present numbers in one hand and the names in the other, shakes them,
and serves up who opens which present. Runs entirely in the browser: no server, no build, no internet.

## Play

1. Open `index.html` in a browser.
2. Enter the names with **Edit names**, or beforehand in `players.js`. The first person brought present 1, the second present 2, and so on (2 to 30 people).
3. Choose a mode and what Santa shakes, press **Fill them up**, then follow the yellow button. Space or Enter also works.

Nobody draws the present they brought (Changing mind has one exception, below). Progress is saved in that browser, so a refresh is safe.
Names typed into the game stay in that browser; `players.js` travels with the files.

## Modes

Pick one on the title screen.

**Shuffle**: Santa shakes both and each person opens the present that comes out.
The last shake settles the last two people, so both results show together.

**Changing mind**: the first person gets a present from Santa. From then on, a name is drawn and that person chooses:

- shake for a new present, which is never the one they brought; or
- take a present someone already has, even the one they brought.

Whoever loses their present shakes for a new one right away, with no choice.
A present can be taken twice; after that its owner keeps it.
If the only present left is the one the last person brought, they get it.
Earlier owners stay crossed out on the tickets at the top, and **See all moves** lists every move in order.

## Language and containers

The game is in English and Russian. It starts in Russian if the browser is set to Russian; the link at the bottom switches at any time.
Santa can shake jars, sacks, cocktail shakers, stockings or glass baubles. Neither choice affects the draw.

## Files

- `players.js`: the list of people
- `draw.js`: the lottery rules
- `strings.js`: all text, in both languages
- `containers.js`: the things Santa can shake; add one here and it appears in the picker (its name goes in `strings.js`)
- `decor.js`: New Year decorations
- `scene.js`: drawing and animation
- `game.js`: game flow, saving, the names form
