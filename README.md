<p align="center">
  <a href="https://penge.robfin.no/"><img src="assets/penge.svg" width="88" alt="Open Penge" /></a>
</p>
<h1 align="center">Penge.</h1>
<p align="center">How much can you spend before your next payday?</p>
<p align="center"><strong><a href="https://penge.robfin.no/">Use Penge at penge.robfin.no →</a></strong></p>
<p align="center">Runs in your browser · Norwegian Bokmål · Norwegian kroner (NOK)</p>

Penge is an open-source budgeting app. Enter your take-home pay and next payday, then add the bills, subscriptions and savings transfers that come out of that paycheck. Penge shows you what’s left for everyday spending.

<a href="https://penge.robfin.no/"><img src="docs/screenshots/overview.png" width="1080" alt="Open Penge — example budget showing the amount left to spend and upcoming payments" /></a>

## From one payday to the next

Say you get paid on the 15th and rent is due on the 1st. Penge puts that rent in the budget for the paycheck that needs to cover it. If you pay early, you can choose which paycheck to use and mark the rent as paid.

Set up recurring payments once. When a subscription goes up, enter the new price and the date it takes effect. At the next payday, you decide whether to carry any leftover money forward.

**[Open Penge in your browser](https://penge.robfin.no/)** or add it to your phone’s Home Screen. You don’t need to install anything or connect a bank account.

You enter amounts yourself, so balances are estimates. Penge doesn’t import transactions or calculate loan interest. Server administrators can access the underlying data. This is a hobby project with [limited security testing](docs/SECURITY-AUDIT.md). The screenshot uses fictional data.

## Self-host Penge

Run a separate instance if you want to manage the database and decide who can join. Your installation starts empty and doesn’t connect to [penge.robfin.no](https://penge.robfin.no/).

You’ll need Git, Python 3, Docker Engine and Docker Compose v2 on a Linux server with around 2 GB of free memory and persistent storage. See the [full self-hosting guide](docs/SELF-HOSTING.md) for HTTPS and network setup.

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

For an HTTPS installation, choose its exact origin on the first run and run this command instead.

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

### Before inviting other people

- Configure HTTPS and adapt the [privacy notice](src/app/privacy/page.tsx) and [terms](src/app/terms/page.tsx) to your installation.
- Set up [email delivery](docs/EMAIL.md) for password resets and verified email changes. Without email, you can share invitation links manually.
- Keep registration invitation-only until you’ve tested email and set `SERVICE_CONTACT`. To allow public signup, set `PUBLIC_REGISTRATION=true` and recreate the app.
- Test [encrypted backups and restores](docs/BACKUPS.md) for PostgreSQL and the media volume. Keep a copy off the server.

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

## License

[MIT](LICENSE) — use, self-host, modify and share Penge, including commercially. Preserve the copyright and license notice. The Robfin.no service credit remains in the app; MIT does not require a visible UI credit. Third-party dependencies retain their own licenses.
