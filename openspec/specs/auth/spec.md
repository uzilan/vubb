# auth Specification

## Purpose
Gates the app behind a Google sign-in through Firebase Auth, and limits the vs computer mode to allow-listed accounts.

## Requirements

### Requirement: Google sign-in gate
The app SHALL show a "Log in with Google" button to signed-out visitors and SHALL show the game setup, score tracking, statistics, restart and vs computer features only to a signed-in user.

#### Scenario: Signed-out visitor
- **WHEN** a visitor opens the app without being signed in
- **THEN** the welcome logo, the welcome heading and the Google login button are shown, and no game setup is shown

#### Scenario: Signing in
- **WHEN** the visitor taps the login button and completes the Google popup
- **THEN** the app keeps the Firebase user and its ID token in the auth store and shows the game setup

### Requirement: Auth state follows Firebase
The app SHALL track the signed-in user through Firebase's auth state listener, so a returning user who is still signed in is recognised on reload without logging in again.

#### Scenario: Reload while signed in
- **WHEN** a signed-in user reloads the page
- **THEN** the listener restores the user and token, and the user sees the app as before

### Requirement: Logging out
The app SHALL offer a Log out button in the header to a signed-in user. Logging out SHALL clear the user and token and reset the score tracker's players.

#### Scenario: Log out
- **WHEN** the user taps Log out
- **THEN** the user is signed out, the score tracker's players are reset and the login button is shown again

### Requirement: Vs computer is limited to allow-listed accounts
The app SHALL offer the vs computer mode only when the signed-in user's email, ignoring letter case, is on the allow-list. The list SHALL hold SHA-256 hashes of the addresses, never the addresses themselves (`VS_COMPUTER_EMAIL_HASHES` in `vsComputerAccess.ts`), because the repository and the site are public. A saved vs computer game SHALL only be shown to an allow-listed account.

#### Scenario: Allow-listed account
- **WHEN** an allow-listed account is signed in
- **THEN** the game type choice includes "Play vs computer"

#### Scenario: Any other account
- **WHEN** any other account is signed in, even with a vs computer game saved in the browser
- **THEN** the "Play vs computer" choice is not offered and the saved vs computer game is not shown
