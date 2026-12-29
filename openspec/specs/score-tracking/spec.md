# score-tracking Specification

## Purpose
Replaces the paper score sheet for a real-life UBB game: a board per game type where the players' points are entered set by set and summed.

## Requirements

### Requirement: Score tracker survives reloads
The players, their names, their points and whether the names are confirmed SHALL be kept in the browser's local storage, so a game in progress is shown again after a reload or a return to the page.

#### Scenario: Return to a game in progress
- **WHEN** the user leaves the page mid-game and opens it again
- **THEN** the same board is shown with the names and points entered so far

### Requirement: UBB board
The UBB board SHALL show a row per player with their name, one points field per set for the 7 sets (headed by the set's series icons: oo, o-, --, ooo, oo-, o--, ---), and the player's sum. A bottom row SHALL show the cards dealt per set: 7, 8, 9, 10, 10, 10, 10.

#### Scenario: Sum updates
- **WHEN** points are entered for a player
- **THEN** that player's sum shows the total of their entered points

### Requirement: Sets are filled in order
A set's fields SHALL be enabled only once every earlier set has a result above zero for at least one player.

#### Scenario: Next set unlocks
- **WHEN** no player has points for set 2
- **THEN** the fields for sets 3 to 7 are disabled

### Requirement: Points are multiples of five
On leaving a UBB points field, a value that is not divisible by 5 SHALL be cleared and a dismissible "Points must be divisible by 5." alert shown. A valid value SHALL hide the alert.

#### Scenario: Invalid points
- **WHEN** the user enters 12 and leaves the field
- **THEN** the field is cleared and the alert is shown

### Requirement: Dealer marker
The UBB board SHALL mark the current dealer with an arrow. The dealer SHALL be the player at index (number of the last set with any points) modulo the number of players, starting with the first player.

#### Scenario: Dealer moves on
- **WHEN** points have been entered for set 1
- **THEN** the arrow marks the second player

### Requirement: Save button after the last set
The UBB board SHALL show a "Save results" button once any player has points above zero for set 7.

#### Scenario: Last set entered
- **WHEN** a player gets points for set 7
- **THEN** the Save results button appears

### Requirement: Long UBB board
The Long UBB board SHALL show a row per player with a checkbox for each of the 7 sets, headed by the set icons. The checkboxes SHALL NOT be stored and the board SHALL NOT offer saving.

#### Scenario: Tick a set
- **WHEN** the user ticks a box on the Long UBB board
- **THEN** the box is ticked for this view only

### Requirement: Longer UBB board
The Longer UBB board SHALL show a row per player with points fields for 13 sets (oo, o-, --, ooo, oo-, o--, ---, oooo, ooo-, oo--, o---, ----) and a sum. Its sets SHALL also be filled in order. It SHALL NOT validate multiples of five and SHALL NOT offer saving.

#### Scenario: Longer UBB sums
- **WHEN** points are entered on the Longer UBB board
- **THEN** each player's sum shows the total of their Longer UBB points

### Requirement: Restart
The header SHALL show a signed-in user a Restart button, disabled until a score tracker game exists. It SHALL ask "Are you certain you want to restart?" with Cancel and Restart; Restart SHALL discard the players and points and return to the setup.

#### Scenario: Nothing to restart
- **WHEN** a signed-in user is on the setup, with no score tracker game
- **THEN** the Restart button is shown but disabled

#### Scenario: Confirm restart
- **WHEN** the user taps Restart and confirms
- **THEN** the players and points are cleared and the game type choice is shown
