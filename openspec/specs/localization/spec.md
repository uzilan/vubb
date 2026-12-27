# localization Specification

## Purpose
Shows the app in English or Swedish, picked from the browser's language.

## Requirements

### Requirement: Language from the browser
The app SHALL use the browser's language (`navigator.language`) and SHALL fall back to English for any text that language does not provide.

#### Scenario: Swedish browser
- **WHEN** the browser language is `sv`
- **THEN** all texts are shown in Swedish

#### Scenario: Unsupported language
- **WHEN** the browser language is German
- **THEN** all texts are shown in English

### Requirement: Every text in both languages
Every user-facing text SHALL have an English and a Swedish version, including the vs computer texts, its status messages and its rejection reasons. Card counts SHALL use plural forms ("1 card", "2 cards").

#### Scenario: New text
- **WHEN** a text is added in English
- **THEN** a Swedish version is added under the same key
