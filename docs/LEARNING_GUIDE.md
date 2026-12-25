# Learn the implementation

## Trace one request

Open src/Pages.jsx and follow the **Investigate incident** click to act in src/Console.jsx. The API wrapper in src/common.jsx adds a JSON content type and a custom header. The browser attaches a session cookie without giving JavaScript access to the secret. In backend/index.js, read middleware order before reading the handler. Checking a role before identifying the session would make that role untrustworthy.

Read identify and membership in backend/auth.js. Authentication establishes who presented a valid credential. Authorization establishes whether that person may perform this operation in this workspace. A valid user can still receive 403. Change the chosen workspace ID in a local test and explain why the server must check the database even though the UI filtered the choices.

## Reason about persistence

Read backend/schema.sql alongside backend/repository.js. The leading workspace column makes tenant-qualified reads natural. A composite primary key allows two teams to use the same human-readable incident number. The recent-record index follows the filter and sort order. JSONB accommodates evolving investigation snapshots but gives up some database-enforced constraints. In an interview, describe moving membership, dependency and incident relationships into more normalized tables as query requirements grow.

Two responders can submit the same revision. The write transaction locks the workspace row, reads the current version and rejects the second stale edit. The cost is contention across unrelated records in the same workspace. A higher-throughput alternative would use a conditional update per incident and a transaction for its event. Explain why a remote provider call must not hold the database lock.

## Separate facts from generated text

Inspect backend/investigation.js, then backend/ai.js. A query ranks only eligible resolved incidents. A run creates short source IDs. The model receives minimal match metadata. The validator accepts allowed recommendation kinds, required fields and known source references. The server supplies the excerpt and resolution from its own snapshot. A suggested cause is still a hypothesis. A valid reference does not prove relevance.

Try a local fixture containing an instruction in the description. Model text is untrusted even after filtering. No tool, shell or status mutation is available to inference. Invalid structured output, timeout or provider rejection produces a labelled local response. Inspect test/review.test.js for the difference between testing a guard and proving that no model will ever hallucinate.

## Inspect the interface

The design review opened Linear, Vercel, Stripe, incident.io, Awwwards, Godly, Codrops, Mobbin, React Bits, Aceternity UI and Magic UI. Useful patterns included concise headline hierarchy, restrained product previews, expressive signal graphics, grid-aligned examples and component-level interaction. OpsMind uses its own layered signal paths, process narrative and operational palette. See src/styles.css for global tokens and src/console.css for the workspace.

In src/Public.jsx, CSS sticky positioning holds a single scene while ScrollTrigger maps progress to one of eight steps. There is no custom scroll wheel handler. React updates only when the stage changes. Effects clean up the animation context. Reduced motion exposes direct controls. The landing page remains usable if the animation chunk fails. Transform and opacity avoid many layout costs, though repainting SVG and chart paths still costs time. Compare loaded bytes and frame timing before claiming an improvement.

## Exercises for maintenance

1. Add a fifth severity. List every schema, filter, report and test that needs updating.
2. Use two fresh local accounts to test a viewer invitation, promotion and removal. Predict which requests should return 401, 403 and 409 before running them.
3. Compare two saved runs, exclude a historical incident and run again. Explain why preserving old evidence matters.
4. Design a cursor for records with equal timestamps using the ID as a tie breaker. Describe how dashboard counts would stay accurate when the client has only one page.
5. Explain why a successful PostgreSQL readiness query and a successful Groq response cannot establish a production service-level objective.
