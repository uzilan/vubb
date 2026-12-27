# instructions Specification

## Purpose
Explains the rules of UBB in the app, with card pictures as examples, so new players can learn the game.

## Requirements

### Requirement: Rules page
Every screen SHALL offer an Instructions button in its top bar, the vs computer game and its results included, that opens the rules, with links to each section: What is UBB?, Seven sets, Decks, Goal, Sets, Buying, Jokers and Counting points.

#### Scenario: Jump to a section
- **WHEN** the user taps the Buying link
- **THEN** the rules scroll to the Buying section

### Requirement: Series and sets
The rules SHALL explain trios (3 or more of a rank) and straights (4 or more of a suit in order) with card examples, that an ace is high or low and a straight never wraps around, the seven sets with cards dealt and required series per set, the decks (two for 3–4 players, three for 5–6, four for 7–8), and the goal: the fewest points after all sets wins.

#### Scenario: Read the seven sets
- **WHEN** the user opens the Seven sets section
- **THEN** a table shows each set's cards dealt, required series and an example

### Requirement: Playing a set
The rules SHALL explain dealing, the draw and discard piles, drawing, laying down (series may be longer than the minimum, may repeat each other, once per set), adding to series after laying down, discarding, going out without a last discard, reshuffling the discard pile except its top card when the draw pile runs out, and dealer rotation.

#### Scenario: Read how a set is played
- **WHEN** the user opens the Sets section
- **THEN** the steps of a set are listed in order

### Requirement: Buying and jokers
The rules SHALL explain buying (order, the extra card as payment, buying back, no limit on buys, no buying after laying down) and jokers (one per series, a joker's card is fixed once played, swapping a joker out of a straight), with card examples.

#### Scenario: Read the joker rules
- **WHEN** the user opens the Jokers section
- **THEN** it explains one joker per series, the fixed card, and joker swaps, with card examples

### Requirement: Counting points
The rules SHALL list the points per card: 2–9 = 5, 10/J/Q/K = 10, ace = 25, joker = 50, and that a card a joker stands in for counts 50.

#### Scenario: Read the points
- **WHEN** the user opens the Counting points section
- **THEN** a table shows the points per card

### Requirement: Rules are in both languages
Every rules text SHALL exist in English and Swedish.

#### Scenario: Swedish browser
- **WHEN** the browser language is Swedish
- **THEN** the rules are shown in Swedish
