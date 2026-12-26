-- Roll back the release marker only. Older code ignores additive fields.
-- Never destroy saved notifications, budgets, evidence or service identifiers.
delete from platform_migrations where version in ('001-platform','002-google');
