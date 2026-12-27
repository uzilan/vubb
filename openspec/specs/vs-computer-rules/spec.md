# vs-computer-rules Specification

## Purpose
The rules engine for a UBB game between the user and computer players (`src/game/`): it deals, validates every move, runs buying and scoring, and rejects anything the rules don't allow.

## Requirements

### Requirement: Players and decks
A game SHALL have 3 to 8 players: the human in seat 0 and 2 to 7 computer players. Each set SHALL be dealt from a fresh shuffle of standard decks with 2 jokers each: two decks for 3–4 players, three for 5–6, four for 7–8.

#### Scenario: Seven players
- **WHEN** a game with 7 players deals a set
- **THEN** four decks (216 cards) are used

### Requirement: Seven sets
A game SHALL be 7 sets with these cards dealt and required series: 7 cards, 2 trios; 8, 1 trio + 1 straight; 9, 2 straights; 10, 3 trios; 10, 2 trios + 1 straight; 10, 1 trio + 2 straights; 10, 3 straights.

#### Scenario: Fourth set
- **WHEN** the fourth set is dealt
- **THEN** each player gets 10 cards and must lay down 3 trios

### Requirement: Dealing and turn order
The first dealer SHALL be picked at random. Each set, the top card after dealing SHALL start the discard pile, the player after the dealer SHALL start, and the next set's dealer SHALL be the next seat.

#### Scenario: Next set
- **WHEN** a set ends and the next one is started
- **THEN** the dealer moves one seat on and the seat after the new dealer starts

### Requirement: Series
A trio SHALL be 3 or more cards of one rank with at least 2 natural cards; suits may repeat. A straight SHALL be 4 or more cards of one suit in consecutive order with at least 3 natural cards; an ace SHALL be low (A-2-3-4) or high (J-Q-K-A), and a straight SHALL NOT wrap around. A series SHALL hold at most one joker.

#### Scenario: Wrap-around rejected
- **WHEN** a player tries to lay down Q♥ K♥ A♥ 2♥
- **THEN** the move is rejected as an invalid series

### Requirement: A joker's card is fixed
A joker SHALL stand for one card, stored with the series. In the middle of a straight the gap decides it; at either end the player SHALL say which end; in a trio it stands for that rank. The card SHALL NOT change afterwards.

#### Scenario: Joker at the end
- **WHEN** a joker is added to 5♦ 6♦ 7♦ without choosing an end
- **THEN** the move is rejected until the 4♦ or 8♦ end is chosen

### Requirement: A turn
A turn SHALL be: draw the top of the draw pile or take the top discard; then, optionally, lay down; then discard one card. A player who empties their hand by laying down or adding SHALL go out without discarding.

#### Scenario: Going out
- **WHEN** a player adds their last card to a series
- **THEN** the set ends without that player discarding

### Requirement: Laying down
Laying down SHALL place exactly the set's required number of trios and straights, each possibly longer than the minimum, at most once per set. Required series MAY repeat a rank or suit, and same-suit straights MAY continue each other.

#### Scenario: Wrong combination
- **WHEN** a player lays down 2 trios in the straights-only third set
- **THEN** the move is rejected as the wrong combination

### Requirement: After laying down
Only a player who has laid down SHALL be able to add cards to any series on the table, or swap a joker out of any straight by putting in the card it stands for. The freed joker SHALL be put into a series without a joker in the same move.

#### Scenario: Add before laying down
- **WHEN** a player who has not laid down tries to add to a series
- **THEN** the move is rejected ("You have to lay down first.")

### Requirement: Buying
When the current player draws from the pile while the discard was just thrown, the discard SHALL be offered to the other players who have not laid down, in seat order after the current player, the discarder last. The first to buy SHALL get the card plus one extra card from the draw pile; then the current player draws. Taking the discard as the draw SHALL NOT count as buying. There SHALL be no limit on buys.

#### Scenario: Someone buys
- **WHEN** the current player draws from the pile and the next eligible player buys
- **THEN** that player gets the discard and one card from the draw pile, and the current player gets their draw

### Requirement: Empty draw pile
When the draw pile runs out, the discard pile except its top card SHALL be shuffled into a new draw pile. This SHALL happen at most twice per set; the next time the pile runs out, the set SHALL end and be scored.

#### Scenario: Third time empty
- **WHEN** the draw pile runs out after two reshuffles in a set
- **THEN** the set ends and every player is scored on their hand

### Requirement: Scoring
At the end of a set, every player SHALL score the cards left in hand: 2–9 = 5, 10/J/Q/K = 10, ace = 25, joker = 50, and a card a joker stands for in a straight on the table = 50. After 7 sets the lowest total SHALL win; tied lowest totals share the win.

#### Scenario: Joker substitute
- **WHEN** a player ends a set holding the 8♦ while a straight on the table has a joker as 8♦
- **THEN** the 8♦ scores 50

### Requirement: Illegal moves are rejected with a reason
The engine SHALL reject a move that breaks a rule and give a reason: invalid series, too many jokers, joker end needed, not your turn, wrong phase, card not in hand, already played, not played yet, wrong combination, joker mismatch, or no such series.

#### Scenario: Out of turn
- **WHEN** a seat moves when it is not their turn
- **THEN** the move is rejected as "not your turn"
