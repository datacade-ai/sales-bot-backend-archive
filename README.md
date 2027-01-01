# Datacade · Campaign orchestration

A sales campaign defines a sequence of actions. Each lead moves through it independently as messages arrive, wait periods expire or work finishes.

## Follow a lead through a campaign

- The [campaign service](src/modules/campaign-v2/campaignsv2.service.ts) creates, edits and starts campaigns.
- The [workflow service](src/modules/workflow-management/service/workflow-campaign.service.ts) connects a campaign to its workflow and builds the node structure.
- The [per-lead workflow service](src/modules/workflow-management/service/workflow-organization-lead.service.ts) processes pending work, handles timeouts and decides which node runs next.

## Related code

[Sales research](https://github.com/datacade-ai/sales-bot-ai-archive) · [Campaign editor](https://github.com/datacade-ai/sales-bot-frontend-archive)

## About this archive

This is a source archive of a retired Datacade service. It contains selected application code for review. Configuration, supporting files and integrations have been omitted or redacted, so the archive cannot run on its own.

The export preserves the dates and merge structure of the original main branch. It uses contributor aliases and replaces commit messages with file summaries. Some commits have empty diffs because the files they changed were excluded. Commit IDs have changed.
