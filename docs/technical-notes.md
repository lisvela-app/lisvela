# Technical notes

Microsoft To Do apps are scheduled to retire on June 30, 2027. Microsoft says underlying APIs and synchronization have separate, later timelines. Check the [official transition guidance](https://support.microsoft.com/en-us/planner/to-do-to-planner) before making availability claims.

Import uses delegated Microsoft Graph `Tasks.Read`. Follow pagination for lists, tasks and checklist items. Store task data separately from access tokens.

Supabase stores lists, memberships, tasks, steps and hashed invitations. RLS restricts access to members. Optimistic version checks protect concurrent task and step changes.
