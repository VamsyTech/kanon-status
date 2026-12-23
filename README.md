# Kanon status

The page at https://status.kanon.systems. It runs on GitHub, away from Kanon's servers.

Every five minutes or so a workflow asks the addresses in `targets.json`, adds the
answers to the history the live page carries, and publishes the page again. There are
no keys here.

To tell people about something, add an entry to `incidents.json` and push:

    { "at": "2026-12-23T10:00:00Z", "title": "What happened", "text": "What we know, what is affected, what is next." }
