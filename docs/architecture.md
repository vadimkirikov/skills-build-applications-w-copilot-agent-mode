# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Use React 19 components for each capability, React Router routes for `/activities`, `/teams`, `/leaderboard`, and `/workouts`, and Bootstrap for the shared layout and accessible content. Route components will keep presentation separate from API access: each component owns its loading, empty, success, and error rendering, while `src/api/client.ts` is the only code that constructs API URLs and performs fetch requests. Relative `/api` paths will remain the default and `VITE_API_BASE_URL` will remain the optional override.
- Logic tier decision: Use the existing Express router under `/api/*` and explicit TypeScript service functions in `octofitService.ts`. Routes will validate the request shape by delegating to services or by passing concise inputs to service functions, translate service failures into the existing JSON error middleware, and avoid broad fallbacks or internal Mongoose cast errors.
- Data tier decision: Define Mongoose schemas in `src/models` for users, teams, activities, and workouts. Keep field validation in schemas, relationships in ObjectIds, and stable cross-record updates in `src/scripts/seed.ts`. Use the shared database configuration rather than introducing direct connection logic outside it.
- Activity tracking approach: Require `user`, `team`, `type`, `minutes`, `points`, and `occurredAt` in the Activity schema. The POST route/service will accept `userId`, `teamId`, `type`, and `minutes`, verify both IDs are well formed and refer to existing records, reject invalid input with a deliberate 4xx status, compute positive points and set `occurredAt`, and store ObjectIds for the references.
- Team management approach: Require a team name and mascot and default `members` to an empty array. Team creation will accept `name`, `mascot`, and optional member ObjectId strings, reject missing names with `400`, validate or reject invalid member references, and return the created/ listed team with members preserved.
- Leaderboard approach: Aggregate each team's Activity points by team, sort totals descending, assign a one-based rank, and return entries shaped as `teamName`, `totalPoints`, and `rank`. The service will retain presentation-independent data, while the route exposes it as `{ leaderboard }`.
- Workout suggestions approach: Look up the user by the decoded `:userEmail`, return a deliberate `404` when no user exists, inspect recent Activity patterns and the user's fitness goal, match recommendations to that context, and return `{ suggestions }` ordered with the best match first. Every suggestion will include title, focus, duration, difficulty, and a reason that explains the match.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — verifies required Mongoose fields, team member defaults, model relationships, and stable, idempotent seed behavior. Failures indicate missing schema validation, incorrect ObjectId relationships, or seed updates that replace or remove unrelated user data.
- API command: `npm run test:api --prefix octofit-tracker/backend` — verifies activity and team creation/listing, cast-safe 4xx input handling, leaderboard ordering/ranks, and user-specific workout recommendations. Failures indicate missing route/service behavior or incorrect HTTP response shapes/statuses.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — verifies routing, shared API client usage, rendered API data, a visible loading state, meaningful empty states, and accessible error alerts. Failures indicate incorrect fetch paths or missing presentation states.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — verifies Express/TypeScript type correctness without emitting output.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — verifies React/TypeScript compilation and production Vite bundling.
- Integration verification: Start MongoDB on `27017`, run the backend on `8000`, and run Vite on `5173`; seed representative data and verify the browser routes through `/api` calls to the Express API. Confirm the browser-facing port uses Vite while the API remains private in Codespaces, except when `VITE_API_BASE_URL` is intentionally configured.

## Tier boundaries

- **Presentation responsibilities:** React and routing render capability-specific views and translate API responses into loading, empty, success, and error states. The frontend contains no database or domain aggregation logic.
- **Logic responsibilities:** Express routes expose the `/api/*` contract, parse requests, and select service operations. Services validate domain inputs and references, implement activity, team, leaderboard, and workout behavior, and return domain errors with deliberate HTTP status codes.
- **Data responsibilities:** Mongoose models own field constraints and relationships. MongoDB stores persisted users, teams, activities, and workouts; the seed script creates or reconciles only stable demo records without clearing unrelated data.
- **Communication:** React calls relative `/api` paths through `src/api/client.ts`; Vite proxies those requests to Express on `8000`. Express reads and updates MongoDB through Mongoose on `27017`. JSON response shapes are the contract between the presentation and logic tiers, while Mongoose documents and ObjectIds are the contract at the data boundary.

## Testing strategy

Work from the data tier outward so each layer is validated against the existing contract before the next layer is implemented:

1. Use the data contract tests as the first feedback loop. Add only the Mongoose fields, required validation, relationships, and seed behavior needed to make `test:data` pass.
2. Use the API contract tests to drive service implementations. Test cast-safe 4xx responses before creating or listing records, then implement leaderboard aggregation and workout matching against the same seeded or test-created data.
3. Use the frontend contract tests to drive route components. Keep fetch behavior in `src/api/client.ts`, add loading and error states before success data, and then verify empty and populated responses for every capability.
4. Use both build commands after contract tests pass to catch type and bundling issues outside the test runtime.
5. Complete integration verification by running MongoDB, the Express API, and Vite together. Exercise each capability through the browser routes and confirm `/api` proxy behavior rather than relying only on component or service mocks.
