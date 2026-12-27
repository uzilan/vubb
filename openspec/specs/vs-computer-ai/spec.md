# vs-computer-ai Specification

## Purpose
Decides the computer players' moves: competent enough to make the game fun, using only what a real player could see.

## Requirements

### Requirement: Fair information
A computer player SHALL decide from its own view only: its hand, the set rule, the table, the discard pile's top card, the draw pile's size, and every player's name, card count, scores and whether they have laid down. It SHALL NOT see other hands or the draw pile's order.

#### Scenario: Deciding a move
- **WHEN** a computer player decides
- **THEN** its decision depends only on that player's view

### Requirement: Drawing and buying
A computer player SHALL take or buy the discard when it wants it, and otherwise draw from the pile or pass. It SHALL want a joker while it has not laid down; otherwise a card that is useful to its hand and that it would not throw straight back. It SHALL NOT buy after laying down or while holding 14 or more cards.

#### Scenario: Useless discard
- **WHEN** the discard fits nothing in a computer player's hand
- **THEN** it draws from the pile, or passes when offered to buy

### Requirement: Laying down
A computer player that has not laid down SHALL lay down as soon as it can, choosing the way that lays down the most cards, the one with the most points first.

#### Scenario: Can lay down
- **WHEN** a computer player's hand holds the set's required series
- **THEN** it lays them down that turn

### Requirement: After laying down
A computer player that has laid down SHALL first swap a joker out of a straight when it holds the card the joker stands for, preferring to put the freed joker in its own series. Next it SHALL add any card that fits a series, then discard.

#### Scenario: Card fits a series
- **WHEN** a computer player that has laid down holds a card that extends a series
- **THEN** it adds that card before discarding

### Requirement: Discarding
A computer player SHALL discard its least useful natural card, the highest-scoring among equals, and a joker only when it holds nothing else. Before laying down, cards SHALL count as useful when they help the trios the set needs (the ranks it holds most) or sit near same-suit cards for a needed straight. After laying down, a card SHALL count as useful when it fits a series on the table.

#### Scenario: Two useless cards
- **WHEN** a computer player must discard and its useless cards are a K♣ and a 4♦
- **THEN** it discards the K♣

### Requirement: Pacing and recovery
The app SHALL play computer moves one at a time, 700 ms apart. If the engine rejects a computer move, the app SHALL log it and play an always-legal fallback move instead.

#### Scenario: Rejected computer move
- **WHEN** a computer player's chosen move is rejected
- **THEN** a fallback move is played and the game continues
