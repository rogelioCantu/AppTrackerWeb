# Glossary

| Term                  | Meaning                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Application**       | One job the user applied to: a unique (company, role) pair. Has a date applied and a current status.                                        |
| **Application event** | Something that happened to an application, derived from one email: `applied`, `update`, `interview_scheduled`, `rejected`, `offer`.         |
| **Meeting**           | A scheduled interview or call tied to an application: start/end time, timezone, meeting link.                                               |
| **Sync**              | Fetching new Gmail messages since the last `historyId` and running them through the parser.                                                 |
| **Processed message** | A Gmail message ID the sync has already classified. Makes sync idempotent.                                                                  |
| **Rules classifier**  | The cheap, deterministic keyword filter that runs before the LLM. Outputs `yes / no / maybe`.                                               |
| **Extractor**         | The LLM step that turns a job-related email into structured fields.                                                                         |
| **Eval set**          | Anonymized fixture emails with expected extractor output, used to measure parser accuracy.                                                  |
| **Gmail connection**  | A user's link to their Gmail account: the encrypted refresh token plus the `historyId` the next sync starts from. One per user.             |
| **needs_reauth**      | Status of a Gmail connection whose refresh token Google rejected (expires every 7 days in Testing mode). The UI asks the user to reconnect. |
