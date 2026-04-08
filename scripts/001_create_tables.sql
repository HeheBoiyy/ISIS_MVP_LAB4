-- CloudFiles MVP schema (simple mode)
-- No RLS, no policies, no triggers, no auth dependencies.

-- 1. Users
CREATE TABLE IF NOT EXISTS public.users (
  user_id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked'))
);

-- 2. Devices
CREATE TABLE IF NOT EXISTS public.devices (
  device_id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  device_type TEXT NOT NULL CHECK (device_type IN ('mobile', 'pc')),
  device_name TEXT,
  last_seen TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Agents
CREATE TABLE IF NOT EXISTS public.agents (
  agent_id UUID PRIMARY KEY,
  device_id UUID NOT NULL UNIQUE REFERENCES public.devices(device_id) ON DELETE CASCADE,
  version TEXT NOT NULL DEFAULT '1.0.0',
  status TEXT NOT NULL DEFAULT 'stopped' CHECK (status IN ('running', 'stopped'))
);

-- 4. Folders
CREATE TABLE IF NOT EXISTS public.folders (
  folder_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  parent_id UUID REFERENCES public.folders(folder_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Files
CREATE TABLE IF NOT EXISTS public.files (
  file_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  size BIGINT NOT NULL DEFAULT 0,
  file_type TEXT,
  folder_id UUID REFERENCES public.folders(folder_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

-- 6. Storage
CREATE TABLE IF NOT EXISTS public.storage (
  storage_id UUID PRIMARY KEY,
  agent_id UUID NOT NULL UNIQUE REFERENCES public.agents(agent_id) ON DELETE CASCADE,
  root_path TEXT NOT NULL,
  total_space BIGINT DEFAULT 0,
  used_space BIGINT DEFAULT 0
);

-- 7. Sync tasks
CREATE TABLE IF NOT EXISTS public.sync_tasks (
  sync_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'done', 'failed')),
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ
);

-- 8. Backups
CREATE TABLE IF NOT EXISTS public.backups (
  backup_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  file_id UUID REFERENCES public.files(file_id) ON DELETE SET NULL,
  folder_id UUID REFERENCES public.folders(folder_id) ON DELETE SET NULL,
  size BIGINT DEFAULT 0,
  name TEXT NOT NULL DEFAULT 'Backup'
);

-- 9. Security settings
CREATE TABLE IF NOT EXISTS public.security_settings (
  security_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(user_id) ON DELETE CASCADE,
  pin_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  pin_hash TEXT,
  biometric_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Sessions
CREATE TABLE IF NOT EXISTS public.sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  device_id UUID NOT NULL REFERENCES public.devices(device_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  ip_address TEXT,
  location TEXT
);

-- 11. Transfers
CREATE TABLE IF NOT EXISTS public.transfers (
  transfer_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  file_id UUID NOT NULL REFERENCES public.files(file_id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('upload', 'download')),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'done', 'failed')),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

-- Minimal indexes
CREATE INDEX IF NOT EXISTS idx_files_user_id ON public.files(user_id);
CREATE INDEX IF NOT EXISTS idx_devices_user_id ON public.devices(user_id);
CREATE INDEX IF NOT EXISTS idx_sync_tasks_user_id ON public.sync_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_transfers_user_id ON public.transfers(user_id);

-- Demo user for MVP
INSERT INTO public.users (user_id, email, password_hash, status)
VALUES ('11111111-1111-1111-1111-111111111111', 'mvp.user@example.com', 'mvp', 'active')
ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email;

-- Demo root category folders for MVP
INSERT INTO public.folders (folder_id, user_id, name, parent_id)
VALUES
  ('55555555-5555-5555-5555-555555555555', '11111111-1111-1111-1111-111111111111', 'Documents', NULL),
  ('66666666-6666-6666-6666-666666666666', '11111111-1111-1111-1111-111111111111', 'Images', NULL),
  ('77777777-7777-7777-7777-777777777777', '11111111-1111-1111-1111-111111111111', 'Videos', NULL),
  ('88888888-8888-8888-8888-888888888888', '11111111-1111-1111-1111-111111111111', 'Archives', NULL)
ON CONFLICT (folder_id) DO UPDATE
SET name = EXCLUDED.name,
    parent_id = NULL;

-- Demo pc device
INSERT INTO public.devices (device_id, user_id, device_type, device_name, last_seen)
VALUES (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'pc',
  'MVP PC Agent',
  NOW()
)
ON CONFLICT (device_id) DO UPDATE
SET last_seen = NOW(),
    device_name = EXCLUDED.device_name;

-- Demo agent
INSERT INTO public.agents (agent_id, device_id, version, status)
VALUES (
  '33333333-3333-3333-3333-333333333333',
  '22222222-2222-2222-2222-222222222222',
  '1.0.0',
  'running'
)
ON CONFLICT (agent_id) DO UPDATE
SET status = EXCLUDED.status,
    version = EXCLUDED.version;

-- Demo storage values for dashboard
INSERT INTO public.storage (storage_id, agent_id, root_path, total_space, used_space)
VALUES (
  '44444444-4444-4444-4444-444444444444',
  '33333333-3333-3333-3333-333333333333',
  '/mvp/local-storage',
  10737418240,
  3221225472
)
ON CONFLICT (storage_id) DO UPDATE
SET total_space = EXCLUDED.total_space,
    used_space = EXCLUDED.used_space,
    root_path = EXCLUDED.root_path;
