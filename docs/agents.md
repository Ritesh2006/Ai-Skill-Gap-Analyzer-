# Multi-Agent Architecture Documentation

## Orchestrator & Tool System
The multi-agent system uses a stateful orchestrator pattern that evaluates incoming user requests, creates an execution plan, invokes specialized domain agents, and executes validated tools through a strict tool registry.

```
                  +-------------------------+
                  |   User Prompt / Goal    |
                  +------------+------------+
                               |
                  +------------v------------+
                  |   Orchestrator Agent    |
                  | (Intent + Plan Engine)  |
                  +------------+------------+
                               |
        +----------------------+----------------------+
        |                      |                      |
+-------v-------+      +-------v-------+      +-------v-------+
| Profile Agent |      |  Skill Agent  |      |   Job Agent   |
+-------+-------+      +-------+-------+      +-------+-------+
        |                      |                      |
        +----------------------+----------------------+
                               |
                  +------------v------------+
                  |      Tool Registry      |
                  | (search_jobs, gap_calc) |
                  +------------+------------+
                               |
                  +------------v------------+
                  |   Synthesizer Engine    |
                  +------------+------------+
                               |
                  +------------v------------+
                  |   Unified JSON Response |
                  +-------------------------+
```

## Agent Catalog
1. **Orchestrator Agent**: Delegates intent, coordinates context.
2. **Profile Agent**: Queries & updates user career state.
3. **Resume Agent**: Analyzes formatting, ATS compatibility, bullet impact.
4. **Career Agent**: Computes hybrid ML recommendations.
5. **Skill Gap Agent**: Performs matrix comparison of current vs target skills.
6. **Job Agent**: Searches & ranks real-world jobs.
7. **Learning Agent**: Builds multi-phase learning paths.
8. **Interview Agent**: Conducts adaptive questions & grades responses.
9. **Market Agent**: Monitors industry trends & salary metrics.
10. **Resume Improvement Agent**: Generates action-oriented resume enhancements.
