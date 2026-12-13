# Incident Tracker: Spec

## Problem
Who logs incidents, and what goes wrong without a tracker? (2-3 sentences)

## Core workflows
1. Report an incident
2. Edit an incident
3. Add a timeline note (optionally changing status)
4. Change status
5. List, filter and search incidents
6. View stats

## Data model: Incident
title, description, severity, status, service, reporter,
createdAt, updatedAt, resolvedAt, timeline[]
(timeline entry: message, author, statusChange, createdAt)

## Rules
- Severities allowed:
- Statuses allowed:
- Legal status transitions:
- What happens when an incident is resolved:

## Out of scope
Auth, real-time updates, notifications