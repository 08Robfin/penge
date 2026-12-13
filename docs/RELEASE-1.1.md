# Penge 1.1.0

This release follows your pay cycle from setup through the next payday. The Norwegian interface uses NOK and works with manually entered amounts.

## From one payday to the next

The overview shows both dates and separates planned spending, savings and the amount available. Mark payments as paid and transfers as completed after moving the money yourself. Choose a paycheck when registering a future bill early. The loan editor supports manual payment plans and dated changes.

![A savings goal and a planned transfer](screenshots/savings.png)

Savings now brings goals, transfers and purchase plans together. A target is optional. Job applications have a separate tracker with dates and status.

## Appearance and navigation

Choose a theme, accent and illustration during setup or change them later. The phone layout uses bottom navigation. The desktop layout keeps the same sections in the sidebar.

![Appearance settings showing the four motifs](screenshots/appearance.png)

## Running an instance

- The signup page can issue a one-use email link before asking for a password. Self-hosted deployments start with administrator invitations only. Review the [configuration](CONFIGURATION.md) before enabling public registration.
- Users can report a bug or suggest a change. Administrators see the message and sender in their inbox and can update its status.
- Invitations use the saved administrator template. When public registration is enabled, users can share a link or request a friend invitation. Email previews and template edits are restricted to administrators.
- Newsletter delivery requires a separate opt-in. Upgrading turns off previous subscriptions because the old default did not demonstrate consent. Existing accounts and budgets are retained.
- The application needs a persistent media volume alongside PostgreSQL. See [upgrade instructions](UPGRADING.md) before changing versions.
