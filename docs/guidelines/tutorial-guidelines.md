# Technical Tutorial Documentation Guidelines

## Objective

After the project has been implemented and tested, conduct a detailed study of the actual codebase and generate a comprehensive technical learning tutorial at `docs/guides/tutorial.md`.

The purpose of this tutorial is to help the developer understand the technologies, programming concepts, frameworks, implementation techniques, and software engineering practices used throughout the project.

The developer has computer science fundamentals and Java/Spring Boot experience but may be a complete beginner in other technologies used in the application.

Use the completed project as a practical learning resource rather than providing a generic programming tutorial.

## 1. Introduction and Learning Objectives

- Briefly introduce the completed application.
- Explain what the developer will learn from this project.
- Identify the prerequisite knowledge required.
- Identify unfamiliar technologies and concepts that will be introduced.
- Provide a recommended order in which to study the tutorial and codebase.
- Refer to `docs/architecture/overview.md` for the overall system architecture.

## 2. Technology Fundamentals

For each major technology used in the project:

- Explain what it is and what problem it solves.
- Introduce the fundamental concepts required to understand the implementation.
- Explain relevant terminology, syntax, conventions, and development practices.
- Provide simple examples before introducing complex project-specific code where necessary.
- Explain how the technology is used in the actual application.
- Compare unfamiliar concepts with Java and Spring Boot equivalents where helpful.
- Focus on the concepts that are relevant to the project rather than attempting to teach the entire technology.

## 3. Development Environment and Project Setup

- Explain the required development tools and runtime environments.
- Explain dependency management and relevant configuration files.
- Explain environment variables and application settings.
- Walk through the actual installation, build, and startup processes.
- Explain important terminal commands and what they do.
- Explain how to run, stop, debug, and troubleshoot the application locally.

## 4. Application Entry Points and Execution Lifecycle

- Identify the actual application entry points.
- Explain what happens when the application starts.
- Explain the initialization of frameworks, configuration, dependencies, and services.
- Explain the order in which important components are initialized.
- Trace the application startup process through relevant source files and functions.

## 5. Backend Code Walkthrough

Where applicable:

- Walk through the important backend modules in a logical learning order.
- Explain relevant language syntax and framework-specific features.
- Explain routes, controllers, services, repositories, models, schemas, and other components used.
- Explain request handling, parameter binding, validation, dependency injection, business logic, and response generation.
- Explain authentication, authorization, and error handling.
- Use actual code snippets and reference their source files.
- Explain how the backend implementation relates to the architecture described in `docs/architecture/overview.md`.

## 6. Database and Persistence Walkthrough

Where applicable:

- Explain the database programming concepts used in the application.
- Walk through database initialization and connection management.
- Explain how application models map to persistent data.
- Explain actual queries and CRUD operations.
- Explain transactions, relationships, constraints, and migrations where relevant.
- Walk through representative database operations using actual code.
- Explain how database errors and invalid data are handled.
- Provide examples showing how stored data changes after application operations.

## 7. Frontend Code Walkthrough

Where applicable:

- Introduce the frontend framework and essential programming concepts.
- Explain components, properties, state, events, lifecycle mechanisms, and rendering.
- Walk through the important pages and reusable components.
- Explain how user interactions are handled.
- Explain how the frontend sends API requests and processes responses.
- Explain loading states, error states, and UI updates.
- Explain styling, responsive design, animations, and accessibility where relevant.
- Explain the actual frontend build process.
- Use representative source code snippets and explain unfamiliar syntax.

## 8. AI Integration Walkthrough

Where applicable:

- Introduce the AI and LLM concepts necessary to understand the application.
- Explain how API keys and environment variables are used.
- Walk through the actual external API client implementation.
- Explain request construction, model configuration, and response handling.
- Explain prompts, system instructions, context, and conversation history.
- Explain Structured Outputs, tool calling, or other mechanisms actually used.
- Explain how AI-generated responses are validated.
- Trace how AI responses trigger application operations or state changes.
- Explain error handling, retries, timeouts, and other reliability mechanisms where implemented.
- Use actual code and representative request-response examples.
- Clearly distinguish application logic from LLM behavior.

## 9. Infrastructure and Configuration Walkthrough

Where applicable:

- Explain Docker, images, containers, volumes, and networking as used in the project.
- Walk through actual Dockerfiles, orchestration files, configuration files, and shell scripts.
- Explain important configuration directives and commands.
- Explain how the different application components are built and connected.
- Explain how persistent data and secrets are managed.
- Explain how to troubleshoot common infrastructure issues.

## 10. Testing Code Walkthrough

- Introduce the testing frameworks and concepts used in the project.
- Explain the difference between unit, integration, and end-to-end tests.
- Walk through representative actual test files.
- Explain test setup, fixtures, assertions, mocking, and teardown where applicable.
- Explain what each selected test verifies and why it is important.
- Explain how to run individual tests and complete test suites.
- Explain how to interpret test results and investigate failures.
- Identify examples of edge cases and failure scenarios.

## 11. End-to-End Implementation Walkthroughs

Select several representative workflows from the application and trace their actual implementation from beginning to end.

For each workflow:

- Explain the user action that initiates the workflow.
- Identify the frontend component and event handler.
- Show the relevant API request.
- Identify the backend route and business logic.
- Explain validation, authorization, and persistence where applicable.
- Explain any external service or AI interaction.
- Show the response returned to the frontend.
- Explain how application state and the user interface are updated.
- Reference actual files, classes, functions, and API endpoints at every step.
- Use code snippets and Mermaid sequence diagrams where helpful.

The purpose of these walkthroughs is to connect individual programming concepts into a complete understanding of how the application works.

## 12. Important Programming Concepts and Engineering Practices

Identify and explain the important programming concepts and software engineering practices demonstrated by the actual codebase.

Examples may include:

- Separation of concerns
- Dependency injection
- Object-oriented programming
- Functional programming
- Asynchronous programming
- State management
- REST API design
- Data validation
- Error handling
- Design patterns
- Configuration management
- Testing and mocking
- Security practices
- AI integration patterns

For each applicable concept:

- Explain its fundamental meaning.
- Explain the problem it solves.
- Show where it appears in the actual codebase.
- Explain how the implementation works.
- Discuss common mistakes and relevant best practices.

## 13. Learning Roadmap

Create a structured learning roadmap based on the completed project.

- Recommend an order in which to study the actual source files.
- Identify the most important files, classes, functions, and components.
- Categorize concepts by learning priority: essential, intermediate, and advanced.
- Identify concepts that the developer should understand thoroughly.
- Identify concepts that only require a basic understanding at this stage.
- Suggest additional topics for further study.
- Provide a glossary of important technical terminology.

## 14. Review Questions and Practical Exercises

- Provide conceptual questions to verify understanding of the technologies and implementation.
- Include questions that require tracing actual application workflows.
- Include code-reading and debugging exercises.
- Suggest small practical modifications that the developer can implement independently.
- Organize exercises from beginner to advanced difficulty.
- Provide expected outcomes and optional hints.
- Keep solutions separate from the exercises so that the developer can attempt them independently.

## 15. Implementation Limitations and Learning Opportunities

- Identify important limitations or educational shortcuts in the actual implementation.
- Explain how selected implementation techniques could be improved.
- Discuss relevant production-ready alternatives.
- Suggest practical extension tasks that would help the developer deepen their understanding.
- Distinguish existing problems from optional learning opportunities.

## Documentation Requirements

- Base all explanations on the actual implemented codebase.
- Review `docs/architecture/overview.md` before preparing the tutorial.
- Use actual source code snippets and accurate file references.
- Clearly label simplified teaching examples that are not part of the actual codebase.
- Explain WHAT the code does, WHY the approach is used, and HOW it works.
- Explain unfamiliar syntax and framework behavior in beginner-friendly language.
- Do not merely paraphrase source code.
- Do not assume prior knowledge of unfamiliar frameworks or tools.
- Explain concepts progressively, from fundamentals to practical implementation.
- Use tables, diagrams, examples, and step-by-step explanations where helpful.
- Prioritize representative and educationally important code rather than copying entire source files.
- Avoid repeating system-level explanations already covered in `docs/architecture/overview.md`. Refer to that document where appropriate.
- Clearly distinguish verified implementation details from assumptions and recommendations.
- Do not invent code, features, tests, or undocumented implementation decisions.
- Omit irrelevant sections and introduce additional topics when required by the actual project.
- Write in clear, professional, beginner-friendly English without sacrificing technical accuracy.
- Do not modify application code while preparing this tutorial.

Act as a senior software engineer and technical mentor teaching a junior developer how to understand, maintain, debug, and extend a completed software project.
