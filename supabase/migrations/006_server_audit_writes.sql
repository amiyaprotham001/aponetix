-- Audit records must be written by the trusted server, not by browser clients.
DROP POLICY IF EXISTS audit_logs_admin_insert ON admin_audit_logs;
REVOKE INSERT, UPDATE, DELETE ON TABLE admin_audit_logs FROM anon, authenticated;
