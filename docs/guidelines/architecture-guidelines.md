# Software Architecture Documentation Guidelines

## Objective

After the project has been implemented and tested, conduct a comprehensive analysis of the actual codebase and create or update the software architecture report at `docs/architecture/overview.md` and its related architecture documents (see Documentation Structure).

The purpose of this report is to help the developer understand the application from a system design and software engineering perspective.

The developer has computer science and programming fundamentals, including Java and Spring Boot experience, but may be unfamiliar with the technologies, frameworks, and architectural patterns used in the project.

Focus on WHAT the system consists of, WHY it is designed this way, and HOW its different components work together.

## Documentation Structure

The architecture documentation is split across focused files. Each topic below lives in exactly one place; other documents link to it rather than repeating it.

| Document | Content |
| --- | --- |
| `docs/architecture/overview.md` | System-level architecture: components, boundaries, technology choices, API contract, workflows, deployment, testing, security, and limits |
| `docs/architecture/data-model.md` | Detailed data model: schema, stored document format, validation rules, initialization, and conditional writes |
| `docs/architecture/decisions/` | One ADR per significant architectural decision, with its context, rationale, and consequences |
| `docs/specs/` | Requirements and acceptance criteria |
| `docs/design/ui.md` | Visual design and interaction conventions |
| `docs/guides/tutorial.md` | Implementation walkthroughs and programming concepts |

- Keep `overview.md` focused on system-level architecture. Summarize a topic covered elsewhere in a sentence or two and link to it.
- Put detailed data model content in `data-model.md`, not in `overview.md`.
- Record each significant architectural decision and its rationale in its own ADR, following `docs/architecture/decisions/README.md`. Summarize and link ADRs from `overview.md` instead of repeating their rationale. To change an accepted decision, add a new ADR that supersedes it.
- Prefer incremental updates: after a change, update only the sections and documents it affects. Regenerate the whole architecture report only when its structure no longer fits the system.

The numbered sections below describe the full scope of the architecture documentation. Place each section's content in the document named above.

## 1. Project Overview

- Explain the purpose of the application and the problems it solves.
- Describe its core features, intended users, and main user workflows.
- Explain the scope and limitations of the application.
- Summarize the overall technical approach.

## 2. Technology Stack and Technology Selection

- Identify all major programming languages, frameworks, libraries, development tools, databases, infrastructure technologies, and external services actually used.
- Explain the role and responsibilities of each technology within the application.
- Explain why each technology is suitable for the project.
- Discuss relevant alternatives, advantages, disadvantages, and trade-offs.
- Compare unfamiliar technologies with Java and Spring Boot equivalents where helpful.
- Distinguish documented selection decisions from inferred advantages.

## 3. System Architecture

- Describe the overall architectural style and system boundaries.
- Identify the major components, layers, modules, and external services.
- Explain the responsibilities of each component.
- Explain how components communicate and depend on each other.
- Explain the separation of concerns within the application.
- Include Mermaid architecture diagrams showing the complete system.
- Explain relevant architectural patterns and software engineering principles.

## 4. Project Structure

- Provide a directory tree of the actual project.
- Explain the purpose of each important directory and file.
- Explain how modules, packages, components, and configuration files are organized.
- Explain the architectural reasoning behind the project structure.
- Identify the main application entry points.
- Distinguish source code, configuration, tests, documentation, generated files, and persistent data.

## 5. Data Architecture and Database Design

Where applicable:

- Write the detailed content of this section in `docs/architecture/data-model.md`. Keep a short summary, an entity-relationship diagram where helpful, and a link in `overview.md`.
- Explain the database technology and persistence strategy.
- Describe the actual data model, entities, fields, data types, and relationships.
- Explain primary keys, foreign keys, indexes, constraints, and normalization where relevant.
- Include an entity-relationship diagram or an appropriate data model diagram.
- Explain how application data is represented, stored, retrieved, and updated.
- Describe database initialization, schema management, migrations, and transactions.
- Explain data integrity, ownership, and isolation.
- Discuss the advantages and limitations of the chosen data architecture.

## 6. Backend and API Architecture

Where applicable:

- Explain the backend architecture and its layers.
- Describe the responsibilities of controllers, routes, services, repositories, models, and other relevant components.
- Document the actual API endpoints, HTTP methods, request formats, response formats, and status codes.
- Explain authentication, authorization, validation, business logic, and error-handling strategies.
- Explain how the backend communicates with the database and external services.
- Discuss API design decisions and conventions.

## 7. Frontend Architecture

Where applicable:

- Explain the frontend architecture and component hierarchy.
- Describe page structure, routing, rendering strategies, and state management.
- Explain the separation between presentation, business logic, and data access.
- Explain how the frontend communicates with the backend.
- Describe the frontend build process and delivery of application assets.
- Explain relevant design patterns and component reuse strategies.

## 8. AI and External Service Architecture

Where applicable:

- Explain how the application integrates with external APIs and AI services.
- Describe the responsibilities of the application and the external services.
- Explain how prompts, context, conversation history, Structured Outputs, tool calling, or other relevant AI mechanisms are managed.
- Explain how external responses are validated and converted into application operations.
- Include sequence diagrams for important AI and external service interactions.
- Discuss reliability, security, privacy, costs, and failure handling.

## 9. System Workflows and Data Flow

- Select representative user workflows from the actual application.
- Trace each workflow across the relevant system components.
- Explain how requests, responses, and data move through the system.
- Explain where validation, authorization, business logic, and persistence occur.
- Include Mermaid sequence diagrams and data flow diagrams where helpful.
- Explain both successful workflows and representative failure scenarios.

## 10. Infrastructure and Deployment Architecture

Where applicable:

- Describe the local development and runtime environments.
- Explain the roles of Docker, containers, images, networks, volumes, and orchestration tools.
- Explain application configuration and environment variable management.
- Describe how application components are built, started, stopped, and connected.
- Explain persistent storage and external service configuration.
- Discuss potential production deployment approaches.

## 11. Testing Architecture

- Explain the overall testing strategy.
- Describe the roles of unit, integration, and end-to-end testing where applicable.
- Explain how tests are organized.
- Describe test isolation, mocking, fixtures, and test environments.
- Explain how the testing strategy supports reliability and maintainability.
- Identify important architectural areas that are not adequately covered by tests, where supported by evidence.

## 12. Security and Reliability

- Explain the implemented security mechanisms.
- Describe how credentials, secrets, sensitive data, and user permissions are managed.
- Explain relevant error-handling and failure-recovery mechanisms.
- Identify architectural security concerns and reliability limitations.
- Clearly distinguish development-only shortcuts from production-ready solutions.

## 13. Design Decisions and Trade-offs

- Record each significant decision and its rationale in an ADR in `docs/architecture/decisions/`. In `overview.md`, summarize the decisions and link their ADRs.
- Summarize the major architectural decisions made during implementation.
- Compare the original development plan with the actual implementation.
- Explain significant deviations from the original plan where documented.
- Discuss alternative architectural approaches.
- Explain trade-offs involving complexity, performance, scalability, maintainability, security, and cost.
- Identify technical debt and architectural limitations.

## 14. Future Evolution

- Explain how the architecture could support additional features.
- Identify potential scalability and maintainability improvements.
- Discuss what would need to change before deploying the application to production.
- Prioritize architectural improvements according to their importance.
- Distinguish necessary improvements from optional enhancements.

## Documentation Requirements

- Base the report on the actual implemented codebase, configuration files, tests, and existing project documentation.
- Reference actual file paths, modules, components, classes, and API endpoints.
- Clearly distinguish verified implementation details, documented decisions, inferred explanations, and recommendations.
- Do not invent reasons for undocumented design decisions.
- Reference related documents (data model, ADRs, specifications, UI design, tutorial) rather than duplicating their content.
- Use Mermaid diagrams, tables, directory trees, and concrete examples wherever helpful.
- Focus on system-level understanding rather than detailed syntax or line-by-line code explanations.
- Include short code snippets only when necessary to explain an architectural decision.
- Leave detailed programming concepts and implementation walkthroughs to `docs/guides/tutorial.md`.
- Omit irrelevant sections and include additional sections when required by the actual project.
- Write in clear, professional, beginner-friendly English without sacrificing technical accuracy.
- Do not modify application code while preparing this report.

Act as a senior software architect explaining a completed software system to a developer who wants to understand its design, structure, and engineering decisions.
