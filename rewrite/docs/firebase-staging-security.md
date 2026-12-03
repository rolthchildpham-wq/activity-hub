# Firebase RTDB staging rules and setup

Fail-closed template for the isolated `activity_hub_staging/$scope/events/$eventId` path only.

- Requires Authentication and custom claim `role=admin`.
- Scope claim can be `scope: "$scope"` or `scopes: {"$scope": true}`.
- Event writes require a valid event envelope.
- Deploy only to a separately pinned staging Firebase project after review. Rules are a template, not evidence of deployment.
