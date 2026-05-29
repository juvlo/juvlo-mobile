# Filter Sheet Design Template

This folder is a design handoff snapshot for improving the board game search filter UI.

Use `FilterSheetTemplate.tsx` as the source of truth for the current behavior and layout:

- Bottom sheet modal with blurred overlay
- Keyboard can push the sheet upward, but the sheet has a top threshold
- Once the threshold is reached, filter content scrolls inside the sheet
- City input uses Google Places city autocomplete and only accepts a selected dropdown value
- Suggestions float over the fields below instead of expanding the sheet
- Reset clears all filters and dismisses the keyboard
- Apply button stays pinned in the footer
- Scroll affordance appears when more content is available below

Prompt idea for Gemini:

> Improve the visual design of this React Native Expo filter sheet while preserving its behavior. Keep the city autocomplete dropdown selection-only, keep the keyboard threshold behavior, keep the pinned Apply button, keep reset behavior, and keep the filter categories: Location, Price, Game Type, Visibility, Availability, and Time. Make the UI cleaner, more polished, and easier to scan.
