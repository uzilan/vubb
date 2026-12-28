# statistics Specification

## Purpose
Shows leagues, charts, per-player figures and the history of all saved UBB games, so players can compare results over time.

## Requirements

### Requirement: Statistics dialog
A signed-in user SHALL have a Statistics button in the header. Opening it SHALL load all games from Firestore, show a spinner while loading, then show three tabs: Statistics, Players and Game History.

#### Scenario: Open statistics
- **WHEN** the user taps Statistics
- **THEN** the games are loaded and the Statistics tab is shown

### Requirement: Leagues
The Statistics tab SHALL show horizontal bar charts of the top 5 for: Winning League (most wins), Most Games Played, Point League (highest single-game sums), Highest Hand (highest single-set points), Lowest Winning Points, and Highest Diff (largest gap between a game's winner and its highest sum).

#### Scenario: Winning league
- **WHEN** the Statistics tab is shown
- **THEN** the Winning League chart lists the 5 players with the most wins and their counts

### Requirement: Averages and set masters
The Statistics tab SHALL show Average Score for players with at least 5 games, with their game counts and a button to sort high or low first, and Set masters: the 5 highest results in a set chosen from a list.

#### Scenario: Set masters for a set
- **WHEN** the user picks "ooo" in the Set masters chart
- **THEN** the chart shows the 5 highest results in the fourth set

### Requirement: Calendar and weekday overviews
The Statistics tab SHALL show vertical bar charts of the number of games per month (Calendar Overview) and per weekday (Weekday Overview), with the count in each label. The Calendar Overview SHALL be filtered by year (defaulting to the latest year, with an "All years" option), with months labelled by short name. "All years" SHALL show one bar per year with that year's total.

#### Scenario: Calendar for a year
- **WHEN** the user picks a year in the Calendar Overview
- **THEN** the chart shows only the months of that year that have games

#### Scenario: Calendar for all years
- **WHEN** the user picks "All years" in the Calendar Overview
- **THEN** the chart shows the total number of games for each year, oldest first

#### Scenario: Weekday overview
- **WHEN** the Statistics tab is shown
- **THEN** the Weekday Overview shows how many games were played on each weekday, Monday first

### Requirement: Player statistics
The Players tab SHALL let the user choose a player from all names in saved games (trimmed, sorted). For the chosen player it SHALL show number of games, max, average (rounded) and min game points, a radar chart of average and max points per set, and a pie chart of how often they placed 1st to 5th.

#### Scenario: Choose a player
- **WHEN** the user chooses a player
- **THEN** that player's figures and charts are shown

### Requirement: Game history
The Game History tab SHALL list saved games newest first, filtered by year (defaulting to the latest year, with an "All years" option). Each game SHALL show its date and a table of each player's set points and sum, with the winner's row highlighted.

#### Scenario: Filter by year
- **WHEN** the user picks a year
- **THEN** only games from that year are listed

### Requirement: Welcome statistics
The setup screen SHALL load the games and, when any exist, show the latest 3 winners (day/month, name, points) and a "Best of" box: most wins, highest game sum, and lowest winning points.

#### Scenario: No games saved
- **WHEN** no games are saved
- **THEN** no welcome statistics are shown
