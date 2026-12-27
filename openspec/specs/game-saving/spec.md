# game-saving Specification

## Purpose
Stores a finished UBB score tracker game in Firestore so it counts in the shared statistics and game history.

## Requirements

### Requirement: Saving a finished game
Saving SHALL add a document to the Firestore `games` collection with the trimmed player names, a row per player (set points `ss`, `sl`, `ll`, `sss`, `ssl`, `sll`, `lll`, missing points as 0, and `sum`), the winner, today's date as `yyyy-MM-dd`, and the saving user's display name in `savedBy` ("N/A" when none).

#### Scenario: Save results
- **WHEN** the user taps "Save results" on the UBB board
- **THEN** the game is added to Firestore and the score tracker is reset to the setup

### Requirement: Winner is the lowest sum
The saved winner SHALL be the player with the lowest point sum, with their name and points. On a tie, the first of the tied players in seat order SHALL be the winner.

#### Scenario: Lowest sum wins
- **WHEN** a game is saved with sums 120, 85 and 140
- **THEN** the player with 85 is saved as the winner with 85 points

### Requirement: Saved confirmation
After saving, the app SHALL show a toast "Game saved. Statistics available above." that stays until the user taps Ok.

#### Scenario: Dismiss confirmation
- **WHEN** the user taps Ok on the toast
- **THEN** the toast disappears

### Requirement: Only UBB games are saved
Long UBB, Longer UBB and vs computer games SHALL NOT be saved to Firestore.

#### Scenario: Vs computer game ends
- **WHEN** a vs computer game ends
- **THEN** nothing is written to Firestore
