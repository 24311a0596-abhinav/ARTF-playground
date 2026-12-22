# ARTF – Advanced QA Playground

## Deploy
1. Push these files to the root of a GitHub repository.
2. Settings > Pages > Deploy from a branch > main, /(root).
3. Login: admin@artf.test / Artf@1234

## Implemented
Login, logout, remember me, password toggle; dashboard totals, date filter; users, products, orders CRUD with search, filter, sort, pagination, bulk delete, CSV; stock controls; tax and discount; multi-step form with draft; retry, autocomplete, drag and drop, nested modal, stopwatch, accordion; theme; reset.

## Not yet implemented
Registration, password reset, profile, roles, session timeout, notifications, charts, order line items, file uploads, calendar, context menu, tabs, shortcuts, separate Edge Case page.

## Scenarios
- QA-001 (Beginner): Log in with valid credentials
- QA-002 (Beginner): Reject invalid email format
- QA-003 (Beginner): Log out
- QA-004 (Beginner): Switch theme and reload
- QA-005 (Beginner): Search users
- QA-006 (Beginner): Open record details
- QA-007 (Beginner): Cancel a deletion
- QA-008 (Intermediate): Create and delete a user
- QA-009 (Intermediate): Combine filter, sort and pages
- QA-010 (Intermediate): Reject duplicate email
- QA-011 (Intermediate): Bulk deactivate users
- QA-012 (Intermediate): Bulk delete orders
- QA-013 (Intermediate): Empty search result
- QA-014 (Intermediate): Invalid date range
- QA-015 (Intermediate): Out of stock guard
- QA-016 (Advanced): Complete multi-step form
- QA-017 (Advanced): Verify conditional field
- QA-018 (Advanced): Preserve data on Back
- QA-019 (Advanced): Validate discount total
- QA-020 (Advanced): Retry failed request
- QA-021 (Advanced): Delayed autocomplete
- QA-022 (Expert): Reorder by drag and drop
- QA-023 (Expert): Nested modal
- QA-024 (Expert): Full record lifecycle
- QA-025 (Expert): Draft survives reload
- QA-026 (Expert): Reset restores data
