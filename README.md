# CS-554-Final-Project

## Prerequisites

- Node 20 or higher
- Docker and Docker Compose (use Orbstack or Docker Desktop or Colima).
- Docker should be running before starting the application or running `docker` commands.

## Setup

Start Colima (if using on macOS) before starting the containers:

```bash
colima start
```

```bash
git clone https://github.com/Alanzo1/CS-554-Final-Project.git
cd CS-554-Final-Project

# install client & server dependencies
cd client && npm ci && cd ..
cd server && npm ci && cd ..

# environment variables
cp server/.env.example server/.env

# start MongoDB and Redis
docker compose up -d
docker compose ps

# image the code runner uses
docker pull node:22-alpine

# add the problems
cd server && npm run seed && cd ..
```

## Running

Use two terminals:

```bash
# Terminal 1: server at http://localhost:4000/graphql
cd server && npm run dev
```

```bash
# Terminal 2: client at http://localhost:5173
cd client && npm run dev
```

Stop the containers with `docker compose down` (`-v` to wipe the database).

If `package.json` changes after a pull, rerun `npm ci` in that folder.

## Adding packages

Install packages from inside `client` or `server`. Commit `package.json` and `package-lock.json` together.

## User Authentication

User authentication is handled through GraphQL using Apollo and Express. Users and their accounts are stored in MongoDB. User account passwords are hashed using bcrypt.

Account creation requirements:

- Usernames must be between 3 and 30 characters.
- Usernames may contain letters, numbers, and underscores.
- Usernames and emails must be unique.
- Passwords must be at least 12 characters.
- Passwords cannot exceed bcrypts byte limit of 72.
- Email must be in a valid email format.

Login creates an authenticated session that is stored in Redis using express-session and connect-redis.

Sessions are regenereated upon successful login to prevent session fixation attacks.
Sessions expire after 24 hours.

Logging out destroys the session in Redis and clears the session cookie.

Login and Logout require the client to support session cookies for authentication to persist between requests.

## Login Rate Limiting

Login attempts (successful and unsuccesful) are limited using Redis which can help to prevent brute-force attacks

Limiting Rules:

- Maximum of 5 login attempts per username per minute.
- Maximum of 30 login attempts per IP address per minute.
- Redis counters expire automatically.
- Login attempts exceeding either limit return a TOO_MANY_REQUESTS error.

## Seeding the Database

From the server directory run:

```bash
npm run seed
```

This will populate the database with initial coding problems and user accounts.

| Username    | ELO | Wins | Losses |
| ----------- | --: | ---: | -----: |
| demoPlayer1 | 100 |    5 |      1 |
| demoPlayer2 |  50 |    3 |      2 |
| demoPlayer3 |   0 |    0 |      0 |

All demonstration accounts use the password `DemoPassword123!`.

These accounts are intended for local testing and demonstration only.

Running the seed script again preserves existing user accounts but
replaces existing coding problems.

## ELO Ranking System

Player rankings are calculated using the Elo rating system.

- All newly registered users start at 0 ELO.
- The K-factor is set to 32.
- Rating changes are calculated based on the difference between
  the two players' existing ratings.
- Defeating a higher-rated player generally awards more ELO.
- ELO changes are rounded to the nearest integer.
- Player ratings cannot fall below 0.
- Wins and losses are recorded regardless of the player's rating.

The minimum rating of 0 is a modification of the standard Elo
system to prevent players from accumulating negative ratings.

The leaderboard retrieves users in descending order of ELO.

### GraphQL Operations

Available on the Apollo Client at http://localhost:4000/graphql

Signup:

```graphql
mutation {
  signup(
    username: "testUser"
    email: "user@test.com"
    password: "Password123!"
  ) {
    _id
    username
    email
    elo
    wins
    losses
  }
}
```

Login:

```graphql
mutation {
  login(username: "testUser", password: "Password123!") {
    _id
    username
    email
  }
}
```

Logout:

```graphql
mutation {
  logout
}
```

Me Query (retrieves authenticated user):

```graphql
query {
  me {
    _id
    username
    email
    elo
    wins
    losses
  }
}
```

Public Profile Query:

```graphql
query {
  profile(username: "testUser") {
    _id
    username
    elo
    wins
    losses
  }
}
```

Leadboard Query (sorted by elo in descending order):

```graphql
query {
  leaderboard {
    _id
    username
    elo
    wins
    losses
  }
}
```
