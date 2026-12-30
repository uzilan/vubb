# vs-computer-play Specification

## Purpose
The screen where the user plays UBB against the computer players: the table, their hand, the actions of a turn, results, and how the screen adapts to phones and desktops.

## Requirements

### Requirement: Game takes over the screen
While a vs computer game exists and an allow-listed account is signed in, the app SHALL show only the vs computer screen, with its own buttons in the top bar. The game SHALL be kept in the browser's local storage, with the hand's sort mode and custom order, and SHALL be shown again after a reload until it is quit or ends. Computer moves SHALL resume after a reload.

#### Scenario: Reload mid-game
- **WHEN** the user reloads during a vs computer game
- **THEN** the same game is shown and play continues from where it was

### Requirement: Dealing
When a game starts, also with Play again, and when a new set starts, the screen SHALL show the cards being dealt: card backs fly from the draw pile to the players in turn, starting after the dealer, while the card counts go up, the user's cards appear face up as they land, and the status line says that cards are being dealt. When all have their cards, the first discard SHALL be turned up. The deal SHALL take 2 seconds whatever the number of players and cards. Until it is over nobody SHALL move and no player SHALL be highlighted. Tapping the game SHALL skip to the end. The deal SHALL NOT be shown after a reload, nor when the device asks for reduced motion.

#### Scenario: New set
- **WHEN** the user taps Next set
- **THEN** the cards of the new set are dealt in 2 seconds, and only then does the first player move

#### Scenario: Skip the deal
- **WHEN** the user taps the game during the deal
- **THEN** all cards are in place and play begins

#### Scenario: Reload during the deal
- **WHEN** the user reloads while the cards are being dealt
- **THEN** the game is shown fully dealt and play begins

### Requirement: Screen layout
The screen SHALL show, from the top: a bar across the window with Scores, Instructions and Quit game buttons centered in it, laid out like the start screen's header; the set strip (the 7 sets' series icons, all in bold lines without a background, the current set slightly larger, bolder and black, coming sets softer and finished sets dimmed); one band, from edge to edge in portrait, with the players, the user first (by first name) and then the computer players, with their name and card count and, at the right edge beside the name, a small outlined icon in the colour of the text (a person for the user, a robot for the computer players), the player to act highlighted with a lighter background and a line below; the table; the log of all actions in the game except passes, left-aligned, the newest first and the older ones smaller and fainter, with room for as many lines as there are players (in landscape, for as many as fit) and scrolling to the rest; the user's hand, centered, below right-aligned radio buttons for sorting; and the instruction bar, its text and buttons centered. The background SHALL be the app's blue and the table green; the top bar, the instruction bar and the band with the players navy; and the main buttons, the line below the player to act, and the outlines of the selected card and the piles that can be tapped gold. The popups (scores, instructions, quitting, results) SHALL use the same colours: cream, with a navy heading and gold and navy buttons.

#### Scenario: Read the rules during a game
- **WHEN** the user taps Instructions during a game, also on a computer player's turn
- **THEN** the rules open over the game, and closing them returns to it

#### Scenario: Status line
- **WHEN** Finn discards the K♦
- **THEN** the top status line reads "Finn discarded K♦"

#### Scenario: History
- **WHEN** four players play and more than four actions other than passes have been made, also in earlier sets
- **THEN** the latest four are shown, the user can scroll to all the others, and the hand stays where it was

#### Scenario: Passes
- **WHEN** Finn discards the K♦ and Anna then passes on buying it
- **THEN** the top status line still reads "Finn discarded K♦"

#### Scenario: User's own place
- **WHEN** Ada Lovelace plays against Anna, Bo and Cleo
- **THEN** the band reads Ada with a person icon, and Anna, Bo and Cleo with a robot icon, and Ada's is highlighted on Ada's turn

### Requirement: Table
The table SHALL show one row per player who has laid down, computer players first and the user last, each with that player's series. Each row SHALL be tagged with the player's name ("You" for the user) in a small label in its top-right corner, taking no width from the cards. Below the rows SHALL be the draw pile, with its count, and the discard pile.

#### Scenario: Row tag
- **WHEN** Bo has laid down
- **THEN** Bo's series are shown in a row with a "Bo" tag in its top-right corner

### Requirement: Red suits
Hearts and diamonds in texts SHALL be shown in red, and spades and clubs in black: in the instruction bar (with a light halo), in the status lines (a darker red on the blue background), and in the joker notes on the table (with a light halo). The joker emoji in the joker notes SHALL be shown white.

#### Scenario: Buy question
- **WHEN** the user is asked "Buy K♥?"
- **THEN** the ♥ is red

### Requirement: Instruction bar
The bar SHALL say what the user can do now: draw, the buy question with Pass and Buy, select a card to discard, tap the discard pile, add to a series or discard, confirm a lay-down, choose a joker end, or pick a series for a freed joker. On computer turns it SHALL be hidden but keep its space, so nothing below moves. It SHALL be at least as high as with buttons, and have the same background as the band with the players, without a border.

#### Scenario: Computer's turn
- **WHEN** a computer player is deciding
- **THEN** the bar is invisible and the hand stays where it was

### Requirement: Drawing and buying
In the user's draw phase, the draw pile and the discard pile SHALL be highlighted alike, both with a hand cursor; tapping the draw pile SHALL draw and tapping the discard pile SHALL take its top card. When the user may buy a discard, the discard pile SHALL be highlighted and the bar SHALL ask to buy it, adding in italics that an extra card is drawn, with Pass and Buy; this SHALL NOT be asked when the user is the next player or has laid down.

#### Scenario: Both piles can be tapped
- **WHEN** it is the user's turn to draw
- **THEN** the draw pile and the discard pile have the same outline and a hand cursor

#### Scenario: Buy a card
- **WHEN** the user taps Buy
- **THEN** the user gets the discard and one extra card

### Requirement: Hand
Tapping a card SHALL select it; tapping it again or another card SHALL change the selection. Dragging a card more than 8 px SHALL reorder the hand. Radio buttons above the hand SHALL sort it by suit, by rank, or in the user's own order, which is offered once they have dragged. By suit and by rank, aces SHALL go after kings, and jokers last. New cards SHALL go last in the user's own order.

#### Scenario: Drag a card
- **WHEN** the user drags a card to another place in the hand
- **THEN** the hand keeps that order and "Your order" is chosen among the radio buttons

### Requirement: New cards are marked
The cards of the latest pickup (a drawn card, a card taken from the discard pile, or a bought card with its extra card) SHALL be outlined until the next pickup or until the user gives a card away. Nothing SHALL be outlined after a new deal.

#### Scenario: Drawn card is marked
- **WHEN** the user draws from the pile while the hand is sorted by suit
- **THEN** the new card is outlined in cream wherever the sorting put it

#### Scenario: Only the latest pickup
- **WHEN** the user bought a card earlier and now draws from the pile
- **THEN** only the drawn card is outlined

### Requirement: Discarding
With a card selected in the play phase, the discard pile SHALL be highlighted and tapping it SHALL discard that card. There SHALL be no Discard button.

#### Scenario: Discard
- **WHEN** the user selects a card and taps the discard pile
- **THEN** the card is discarded and the turn passes on

### Requirement: Laying down
The Lay down button SHALL be shown only on the user's play phase, before they have laid down, and only when the hand can make the set's required series. Lay down SHALL find the ways that lay down the most cards (up to 10, most points first) and preview the first on the table as a "You" row, its cards out of the hand. The bar SHALL ask "Lay down like this?" with ‹ i/n › to step through the options, Cancel and Confirm.

#### Scenario: Nothing to lay down
- **WHEN** the user's hand cannot make the set's series
- **THEN** no Lay down button is shown

#### Scenario: Confirm a lay-down
- **WHEN** the user taps Lay down and then Confirm
- **THEN** the previewed series are laid down

### Requirement: Adding and joker swaps
After laying down, the user SHALL add a selected card by tapping a series it fits, which is outlined. When a joker could go at either end, the bar SHALL ask "Joker as" with a button per end. Selecting the card a straight's joker stands for and tapping that straight SHALL swap it; the freed joker SHALL be shown in the bar until the user taps a series without a joker for it.

#### Scenario: Swap a joker
- **WHEN** the user taps a straight with the selected card its joker stands for
- **THEN** the joker is freed and the bar asks for a series to put it in

### Requirement: Only legal moves
The screen SHALL only offer moves the rules allow, so there are no messages about illegal moves. A move the engine still rejects SHALL be logged and leave the game as it was.

#### Scenario: Tapping out of turn
- **WHEN** the user taps a pile or a series on a computer player's turn
- **THEN** nothing happens and no message is shown

### Requirement: Scores and results
The Scores button SHALL open a drawer with a score table: sets as columns, the current set marked, "…" for the set in progress, the dealer marked, and the lowest total highlighted. When a set ends, the results SHALL show the score table with Next set and Quit game, in that order. When the game ends, they SHALL show the winner (all tied winners), Back to leave the game, and Play again to start a new game with the same name and player count.

#### Scenario: Game over
- **WHEN** the seventh set ends
- **THEN** the winner is announced with Back and Play again

### Requirement: Quitting
Quit game SHALL ask "Quit this game?" before ending the game; ending it SHALL return to the setup.

#### Scenario: Quit
- **WHEN** the user confirms Quit game
- **THEN** the game is removed and the game type choice is shown

### Requirement: Layout follows the window
The layout SHALL switch to landscape (table on the left, info on the right, hand along the bottom) when the window is wider than tall and at most 600 px high, and be portrait otherwise. There SHALL be no manual toggle. With more than 3 players, their places in the band SHALL be compact.

#### Scenario: Phone turned sideways
- **WHEN** a phone is turned to landscape
- **THEN** the landscape layout is shown

### Requirement: Desktop scaling
When the window is wider than tall and more than 600 px high, the whole game below the top bar SHALL be scaled up to fit the height left by the bar (and the window's width), at most 2×, never below 1×. The scale SHALL follow the window and the game's own height, so the hand stays in view as the table fills. Within a set the scale SHALL only shrink as the game grows; it SHALL grow again only when the window is resized or a new set starts, so it cannot flicker between two sizes.

#### Scenario: Large desktop window
- **WHEN** the game is shown in a 1500×860 window with an empty table
- **THEN** it is scaled up so it fills the window's height below the top bar

#### Scenario: No flicker
- **WHEN** a row of series wraps at one scale and fits at the smaller one
- **THEN** the game settles at the smaller scale instead of switching back and forth

#### Scenario: Phone
- **WHEN** the game is shown on a phone held upright
- **THEN** it is not scaled
