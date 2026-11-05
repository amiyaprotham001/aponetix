# FluentStep BD — Backup & Restoration Guide

## Data Backup
1. **In-App JSON Export:**
   - Click "ডেটা ব্যাকআপ এক্সপোর্ট (JSON)" in the application footer or under Admin Center.
   - Generates a timestamped JSON file containing all canonical lessons, custom vocabulary, user progress, flashcards, notebooks, and audit logs.

2. **Database Dump (Supabase/PostgreSQL):**
   ```bash
   pg_dump -h <host> -U <user> -d <database> -f backup.sql
   ```

## Restoration
1. To restore in the browser: Upload the exported JSON file or load via `StorageService`.
2. To restore PostgreSQL: Run `psql -h <host> -U <user> -d <database> -f backup.sql`.
