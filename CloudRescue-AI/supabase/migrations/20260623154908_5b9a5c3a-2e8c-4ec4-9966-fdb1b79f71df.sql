
-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'operator', 'viewer');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Incidents
CREATE TABLE public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'aws',
  environment TEXT NOT NULL DEFAULT 'production',
  severity TEXT NOT NULL DEFAULT 'high',
  status TEXT NOT NULL DEFAULT 'investigating',
  affected_services JSONB NOT NULL DEFAULT '[]'::jsonb,
  root_cause TEXT,
  confidence INTEGER,
  rto TEXT,
  rpo TEXT,
  risk_level TEXT,
  risk_score INTEGER,
  strategy TEXT,
  source TEXT NOT NULL DEFAULT 'watcher',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);
GRANT SELECT ON public.incidents TO authenticated;
GRANT ALL ON public.incidents TO service_role;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read incidents" ON public.incidents FOR SELECT TO authenticated USING (true);

-- Investigation steps
CREATE TABLE public.investigation_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  agent TEXT NOT NULL,
  label TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  findings JSONB NOT NULL DEFAULT '[]'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
GRANT SELECT ON public.investigation_steps TO authenticated;
GRANT ALL ON public.investigation_steps TO service_role;
ALTER TABLE public.investigation_steps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read steps" ON public.investigation_steps FOR SELECT TO authenticated USING (true);

-- Cloud evidence
CREATE TABLE public.cloud_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'aws',
  service TEXT NOT NULL,
  evidence JSONB NOT NULL,
  summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.cloud_evidence TO authenticated;
GRANT ALL ON public.cloud_evidence TO service_role;
ALTER TABLE public.cloud_evidence ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read evidence" ON public.cloud_evidence FOR SELECT TO authenticated USING (true);

-- Recovery actions
CREATE TABLE public.recovery_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  ord INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  command TEXT NOT NULL,
  risk TEXT NOT NULL DEFAULT 'medium',
  approval_status TEXT NOT NULL DEFAULT 'pending',
  executed_at TIMESTAMPTZ,
  execution_output TEXT
);
GRANT SELECT ON public.recovery_actions TO authenticated;
GRANT ALL ON public.recovery_actions TO service_role;
ALTER TABLE public.recovery_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read actions" ON public.recovery_actions FOR SELECT TO authenticated USING (true);

-- AWS snapshots (rolling state for diffing)
CREATE TABLE public.aws_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.aws_snapshots TO authenticated;
GRANT ALL ON public.aws_snapshots TO service_role;
ALTER TABLE public.aws_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated read snapshots" ON public.aws_snapshots FOR SELECT TO authenticated USING (true);

-- Approval tokens (signed email links)
CREATE TABLE public.approval_tokens (
  token TEXT PRIMARY KEY,
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  decision TEXT NOT NULL CHECK (decision IN ('approve','reject')),
  used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.approval_tokens TO service_role;
ALTER TABLE public.approval_tokens ENABLE ROW LEVEL SECURITY;

-- Audit log
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES public.incidents(id) ON DELETE SET NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin read audit" ON public.audit_logs FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
