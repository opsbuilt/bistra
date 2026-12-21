# Wireframes v1

Text sketches for a phone (375 px wide). They fix content and order, not looks. On desktop the content stays one centred column, and the Today cards sit side by side.

## 1. First run (3 steps, about 4 taps)

```
+------------------------------+   +------------------------------+
| [logo] bistra                |   | <  Step 2 of 3               |
| Daily puzzles for a          |   | Who is playing?              |
| sharp mind.                  |   |                              |
|                              |   | [icon] Kids 5-8              |
| Choose your language         |   |        Pictures, no timers   |
| (*) English                  |   | [icon] Kids 9-12             |
| ( ) Slovenščina              |   |        Simpler words, sums   |
| ( ) Polski                   |   | [icon] Teens & adults        |
| ( ) Română                   |   |        The standard set      |
|                              |   | [icon] 65+                   |
| [        Continue        ]   |   |        Large text, no rush   |
| No account. No ads.          |   | You can change this anytime. |
+------------------------------+   +------------------------------+

+------------------------------+
| <  Step 3 of 3               |
| Pick a shape and a name      |
| (circle)(star)(leaf)(wave)   |
| (moon)(square)(drop)(sun)    |
| Name (optional) [_________]  |
| A nickname is fine. It stays |
| on this device.              |
| [      Start playing     ]   |
+------------------------------+
```
- The browser language is preselected, so step 1 is normally one tap.
- One tap on an age group moves on. An empty name becomes "Player 1".
- Opening a shared game link skips setup: the game starts with standard settings, and setup is offered afterwards.

## 2. Today (home)

```
+------------------------------+
| [logo] bistra     (star) Mia |  <- tap: switch or add player
| Monday, 21 December          |
| 3 days in a row              |
|                              |
| Today's puzzles              |
| +--------------------------+ |
| | [icon] Memory pairs      | |
| | Memory        [ Play ]   | |
| +--------------------------+ |
| | [icon] Sudoku 6x6        | |
| | Logic         [ Play ]   | |
| +--------------------------+ |
| | [icon] Sliding puzzle    | |
| | Spatial       Done 2:14  | |
| +--------------------------+ |
|                              |
| All games                    |
| [icon][icon][icon]           |
| [icon][icon][icon]           |
+------------------------------+
| [Today]   [Stats]  [Settings]|
+------------------------------+
```
- The 3 suggestions change daily, come from different skills, and only include games that suit the age group.
- Finishing any one daily puzzle keeps the streak. After a missed day: "Welcome back. A new streak starts today." No guilt messages.

## 3. Game

```
+------------------------------+
| <  Memory pairs    [?] [II]  |  <- how to play, pause
| Daily - Medium       Moves 6 |  <- timer only if switched on
|                              |
|   [ ][ ][ ][ ]               |
|   [ ][o][ ][ ]               |
|   [ ][ ][ ][o]               |
|   [ ][ ][ ][ ]               |
|                              |
| [Restart]          [ Hint ]  |  <- hint only where the game has one
+------------------------------+
```
- **How to play:** opens by itself the first time; 3 short steps with a picture, plus a read-aloud button if the device has a voice for the language.
- **Pause:** hides the board, so pausing gives no advantage. Resume, Restart, Difficulty, Leave.
- **Restart:** asks first only when there is progress to lose.
- **Finish:** "Nice. 14 moves, your best so far." Then [Play another] and [Back to Today].
- **Difficulty nudge:** a line on the finish card: "Three in a row. Try Hard next?" [Try Hard] [Stay on Medium]. Never switched silently.

## 4. What changes by age group

| | Kids 5-8 | Kids 9-12 | Teens & adults | 65+ |
|---|---|---|---|---|
| Text size | 20 px | 18 px | 17 px | 20 px and up |
| Smallest tap target | 64 px | 48 px | 48 px | 56 px |
| Timer | None | Off, optional | On, optional | Off, optional |
| Today screen | 3 big picture cards | Standard | Standard | 3 large cards, one column |
| Bottom menu | Today only; settings behind the player icon | All | All | All, always with text labels |
| Instructions | Pictures + read aloud | Short text | Short text | Full steps, always one tap away |
| Contrast | Standard AA | Standard AA | Standard AA | High contrast on |

## 5. Settings and Stats
- **Settings:** language, age group, difficulty per game, timer, theme (light/dark/device), players (rename, delete with a confirmation), privacy.
- **Stats:** current and best streak, puzzles finished, personal best per game. Nothing compared with other people.
