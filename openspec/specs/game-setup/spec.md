# game-setup Specification

## Purpose
Lets a signed-in user choose what to play, how many players take part and, for the score tracker, the players' names, before a game starts.

## Requirements

### Requirement: Game type choice
When no game is in progress, the app SHALL show a radio choice of game type: UBB, Long UBB and Longer UBB, plus "Play vs computer" for the allow-listed account. UBB SHALL be selected by default.

#### Scenario: Default choice
- **WHEN** a signed-in user opens the app with no game in progress
- **THEN** the UBB radio is selected

### Requirement: Player count
The app SHALL let the user pick the number of players with a slider from 3 to 8, labelled with each value, defaulting to 4. A stored count below 3 SHALL be raised to 4 when the slider is shown.

#### Scenario: Picking a count
- **WHEN** the user moves the slider to 6
- **THEN** the label reads "Players: 6" and 6 is kept as the player count

### Requirement: Starting a game
The Start button SHALL start the chosen game type. For vs computer it SHALL start a vs computer game with the signed-in user plus (player count − 1) computer players. For the score tracker types it SHALL create the given number of empty players and go to the name entry.

#### Scenario: Start the score tracker
- **WHEN** UBB is selected with 4 players and the user taps Start
- **THEN** four players with empty names, 7 empty set scores and 13 empty Longer UBB scores are created, and the name entry is shown

#### Scenario: Start vs computer
- **WHEN** "Play vs computer" is selected with 5 players and the user taps Start
- **THEN** a vs computer game starts with the user and 4 computer players

### Requirement: Player names
After starting the score tracker, the app SHALL show one name field per player ("Player 1", "Player 2", …). Names SHALL be trimmed when a field loses focus. Continue SHALL stay disabled until every name is non-blank. Back SHALL discard the players and return to the game type choice.

#### Scenario: Missing name
- **WHEN** one of the names is empty or only spaces
- **THEN** Continue is disabled

#### Scenario: Confirm names
- **WHEN** every name is filled in and the user taps Continue
- **THEN** the names are confirmed and the chosen board is shown

### Requirement: Welcome statistics on the setup screen
While no game is in progress, the setup screen SHALL show the latest winners and best-of figures described in the statistics capability.

#### Scenario: Setup screen
- **WHEN** a signed-in user is on the setup screen and saved games exist
- **THEN** the welcome statistics are shown below the setup
