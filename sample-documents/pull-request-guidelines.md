# Engineering Pull Request Guidelines

- **Document Title:** Engineering Pull Request Guidelines
- **Category:** Engineering
- **Version:** 1.2
- **Effective Date:** 2023-06-15
- **Department:** Engineering
- **Owner:** Principal Architect
- **Status:** Active

## Mandatory Pull Request Requirements
Every Pull Request (PR) submitted to any company repository must include:
1. **Clear Title & Description:** Concise summary of changes and context.
2. **Linked Issue/Ticket:** Reference to the ticket ID (e.g., JIRA-1234).
3. **Test Results & Proof of Verification:** Screenshots, automated test execution logs, or console output demonstrating success.
4. **Self-Review Checklist:** Confirmation that linting and unit tests pass locally.

## Approval & Review Rules
- **Peer Approval:** At least one peer review approval from a senior or qualified team member is required before merging.
- **Strict Self-Approval Rule:** An engineer **CANNOT approve their own pull request**, under any circumstances.
- Branch protection settings strictly enforce this rule across all main and production branches.
Title: Pull Request and Code Review Guidelines
Category: Engineering
Version: 3.1
Effective Date: 15 June 2026
Status: Active
Pull Request Requirements
Every pull request must include:
•
•
•
•
•
•
•
A clear title
A description of the problem and solution
A link to the relevant Jira ticket
Testing instructions
Screenshots for user-interface changes
Database migration notes, where applicable
Known limitations or follow-up work
Review Requirements
At least one engineer other than the author must approve the pull request.
Changes affecting authentication, authorization, payments, or sensitive data require approval from a
senior engineer.
Authors must not approve their own pull requests.
Quality Requirements
Before requesting review, the author should ensure:
•
•
•
•
•
•
•
Automated tests pass
Linting passes
Secrets are not included
Temporary debugging code is removed
Error handling is appropriate
New behaviour is tested
Documentation is updated where required
AI-generated code must be reviewed and understood by the submitting engineer. The use of an AI tool
does not reduce the author’s responsibility for security, correctness, or maintainability.