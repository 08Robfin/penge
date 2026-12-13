<p align="center">
  <a href="https://penge.robfin.no/"><img src="assets/penge.svg" width="88" alt="Open Penge" /></a>
</p>
<h1 align="center">Penge.</h1>
<p align="center">How much can you spend before your next payday?</p>
<p align="center"><strong><a href="https://penge.robfin.no/">Use Penge at penge.robfin.no →</a></strong></p>
<p align="center">Runs in your browser · Norwegian Bokmål · Norwegian kroner (NOK)</p>

Penge is an open-source budgeting app. Enter your take-home pay and next payday, then add the bills, subscriptions and savings transfers that come out of that paycheck. Penge shows you what’s left for everyday spending.

<p align="center">
  <a href="https://penge.robfin.no/"><img src="public/mail/penge-introduksjon.png" width="1080" alt="Open Penge — 32 500 kr in take-home pay leaves 15 600 kr after bills and savings." /></a>
</p>

<div align="center">
  <p>Version 1.1.0 · 13 December 2026 · MIT · <a href="docs/RELEASE-1.1.md">What's new in 1.1</a></p>

  <p>
    <a href="https://github.com/08Robfin/penge/actions/workflows/ci.yml"><img src="https://github.com/08Robfin/penge/actions/workflows/ci.yml/badge.svg" alt="Automated checks" /></a>
    <img src="https://img.shields.io/badge/Node.js-24-285f43?logo=nodedotjs&logoColor=white" alt="Node.js 24" />
    <img src="https://img.shields.io/badge/PostgreSQL-17-285f43?logo=postgresql&logoColor=white" alt="PostgreSQL 17" />
    <img src="https://img.shields.io/badge/Self--hosted-Docker-285f43?logo=docker&logoColor=white" alt="Docker self-hosting" />
  </p>

  <p>
    <a href="#quick-start">Self-host Penge</a> ·
    <a href="#what-you-can-do">Features</a> ·
    <a href="docs/SELF-HOSTING.md">Self-hosting guide</a> ·
    <a href="docs/SECURITY-AUDIT.md">Testing and limitations</a>
  </p>
</div>

## Your paycheck, with a plan

Say you get paid on the 15th and rent is due on the 1st. Penge puts that rent in the budget for the paycheck that needs to cover it. If you pay early, you can choose which paycheck to use and mark the rent as paid.

Set up your bills, subscriptions, loan payments and savings transfers once, then mark them as paid as you go. You enter the figures yourself. There’s no need to record every individual transaction.

<a href="https://penge.robfin.no/"><img src="docs/screenshots/overview.png" width="1080" alt="Open Penge — example budget showing the amount left to spend and upcoming payments" /></a>
<p align="center"><sub>Demo account and invented amounts. Every new installation starts with its own empty database.</sub></p>

**[Open Penge in your browser](https://penge.robfin.no/)** or add it to your phone’s Home Screen. You don’t need to install anything or connect a bank account.

## What you can do

| | |
| --- | --- |
| 💸 **Plan each paycheck**<br />Budget from one payday to the next. Carry money forward only when you choose to. | ✅ **Keep track of payments**<br />Mark individual payments as paid. Pay ahead and choose which paycheck funds them. |
| 🔁 **Manage recurring costs**<br />Bills, subscriptions and minimum loan payments, with dated changes when amounts go up or down. | 🌱 **Make room for savings**<br />Savings accounts, recurring transfers, balance adjustments and purchase plans. |
| 🔒 **Keep budgets separate**<br />Administrator invitations or optional email-verified signup. Each account has its own budget. | ✉️ **Stay in touch**<br />Branded invitations and password recovery, plus Markdown newsletters with preview and unsubscribe. |

### Make Penge your own

<p align="center">
  <a href="https://penge.robfin.no/"><img src="public/mail/penge-utseende.png" width="1080" alt="Open Penge — choose from six accent colors and four landscapes, Fjord, Nordlys, Kyst and Åser." /></a>
</p>

<table>
<tr><td width="32%"><img src="docs/screenshots/mobile.png" alt="Dark mode with bottom navigation on a phone" width="290" /></td>
<td width="68%">
<h3>Choose your view</h3>
<p>Follow a savings goal, plan a purchase or review a loan. Track job applications separately. Send suggestions and bug reports straight to the administrator.</p>
<img src="docs/screenshots/appearance.png" alt="Appearance settings with four landscape illustrations and six accent colors" />
<p>Change the accent and landscape, turn off illustrations or follow the system theme. Install Penge on your Home Screen and use the bottom navigation on a phone.</p>
</td></tr></table>

**Current scope:** Norwegian Bokmål interface and NOK. Balances are user-maintained estimates. Penge does not provide bank synchronization, automatic transaction imports, interest/amortization calculations, multi-currency accounting or full offline editing.

## One step at a time

Choose how your dashboard looks, enter your take-home pay and payday, then review your commitments before saving.

<p align="center">
  <img src="docs/screenshots/onboarding.png" width="900" alt="First-run theme and landscape selection" />
</p>

## Quick start

To use Penge without running a server, [open penge.robfin.no](https://penge.robfin.no/). The steps below create a separate, self-hosted instance.

You need **Docker Engine + Docker Compose v2**, Python 3, Git and a Linux server with roughly **2 GB free memory** and enough persistent disk. The app runs Node 24 inside Docker; you do not need to replace your host's Node installation.

### 1. Get the source

```sh
git clone https://github.com/08Robfin/penge.git
cd penge
```

### 2. Create your private configuration

```sh
python3 scripts/create-env.py
```

This creates a mode-600 `.env` with a unique instance name and fresh, independent database and authentication secrets. It refuses to overwrite an existing configuration.

For an HTTPS installation, run the following command **instead** of the one above. Replace the example URL with your exact origin.

```sh
python3 scripts/create-env.py --url https://budget.example.org
```

Alternatively, copy `.env.example` and choose a unique `COMPOSE_PROJECT_NAME` and replace the secret placeholders yourself. Never reuse another installation's secrets or commit your real `.env`.

### 3. Start Penge

```sh
docker compose up -d --build
docker compose ps
```

Open **http://localhost:3000** on the server. The default listener is loopback only. The stack initializes its own PostgreSQL volume and applies migrations before starting the app and mail worker.

### 4. Create your first account

```sh
docker compose run --rm tools run admin -- invite you@example.org
```

Open the printed invitation link privately and register with a unique password. Then grant your account administrator access:

```sh
docker compose run --rm tools run admin -- grant-admin you@example.org
```

Refresh Penge. **Administrasjon** now lets you invite people and manage access.

> The source contains no existing users or budgets, and a fresh installation never connects to the developer's running instance.

## Optional public signup

Keep the default invitation-only setting while you create the first administrator. Configure email and set `SERVICE_CONTACT` to a public support address. After reviewing the local notices and testing delivery, set `PUBLIC_REGISTRATION=true` in your private environment and recreate the app. This enables both self-service signup and friend invitations. Newsletters remain opt-in.

## Email that belongs to your instance

Set **`RESEND_API_KEY` or `SMTP_URL`**, plus a verified **`MAIL_FROM`**, in your private configuration. Keep the mail worker running.

- **Invitations** explain Penge and include a personal registration link.
- **Forgot password** sends a short-lived, single-use link for an existing account. It never creates a new account.
- **Newsletters** share the same design, support Markdown and include privacy, operator credit and unsubscribe links.

Without a delivery provider, invitations can be copied manually. Password recovery, verified email changes and newsletter sending require email configuration.

[Email setup and delivery details →](docs/EMAIL.md)

## Your data and your server

Penge stores financial data in your own PostgreSQL database. Public APIs scope financial records to the signed-in account. Passwords use Argon2id, and queued emails are encrypted.

Infrastructure administrators still have technical access to the database. Penge is a hobby project, not a bank or professional financial service. It has had limited internal and automated testing, not a professional security audit or independent penetration test. There is no guarantee that it is secure, correct or suitable for your data; use it at your own risk. See [testing and limitations](docs/SECURITY-AUDIT.md).

Before inviting real users, configure HTTPS, replace the sample [privacy](src/app/privacy/page.tsx) and [terms](src/app/terms/page.tsx) pages with accurate local notices, and test encrypted backups of both PostgreSQL and the media volume. Keep a recovery copy off the host.

## Version 1.1

GitHub contains reviewed release snapshots. The hosted service can change independently. A push does not deploy anything. Read the [release notes](docs/RELEASE-1.1.md) and [upgrade guide](docs/UPGRADING.md) before moving from 1.0.

## Find your way

| Guide | What it covers |
| --- | --- |
| [Self-hosting](docs/SELF-HOSTING.md) | HTTPS, networks, persistence and first-time setup |
| [Configuration](docs/CONFIGURATION.md) | Every environment variable and operator branding |
| [Email](docs/EMAIL.md) | Resend/SMTP, templates, delivery and unsubscribe |
| [Backups and recovery](docs/BACKUPS.md) | Encrypted archives and isolated restore verification |
| [Upgrades](docs/UPGRADING.md) | Controlled releases and rollback |
| [Development and tests](docs/DEVELOPMENT.md) | Node 24, isolated fixtures, Git checks and CI |
| [Testing and limitations](docs/SECURITY-AUDIT.md) | What was checked and what is not guaranteed |
| [Contributing](CONTRIBUTING.md) | Focused changes and review expectations |

<details>
<summary><strong>Troubleshooting</strong></summary>

- **Startup fails:** check that secrets are independent and the application origin is exact. Never paste `.env` into an issue.
- **403 after changing domains:** update `BETTER_AUTH_URL` to the browser's origin, then recreate app/worker containers.
- **Mail stays pending:** check the worker and private provider/sender configuration.
- **Data seems missing:** confirm `COMPOSE_PROJECT_NAME` and the intended existing volume before changing anything.
- **Old Home Screen icon:** refresh the site or reinstall the shortcut.

</details>

## Built with

**Next.js · React · TypeScript · Better Auth · Argon2id · PostgreSQL · Zod · Docker Compose**

Automated checks cover tests, types, builds, dependencies, secret patterns, source and container images. These are limited checks, not security certification. Screenshots use synthetic data.

## License

[MIT](LICENSE) — use, self-host, modify and share Penge, including commercially. Preserve the copyright and license notice. The Robfin.no service credit remains in the app; MIT does not require a visible UI credit. Third-party dependencies retain their own licenses.
