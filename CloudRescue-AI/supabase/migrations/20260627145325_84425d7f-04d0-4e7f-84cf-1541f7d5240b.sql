
GRANT SELECT ON public.incidents, public.investigation_steps, public.cloud_evidence, public.recovery_actions TO anon;
CREATE POLICY "Anon read incidents" ON public.incidents FOR SELECT TO anon USING (true);
CREATE POLICY "Anon read steps" ON public.investigation_steps FOR SELECT TO anon USING (true);
CREATE POLICY "Anon read evidence" ON public.cloud_evidence FOR SELECT TO anon USING (true);
CREATE POLICY "Anon read actions" ON public.recovery_actions FOR SELECT TO anon USING (true);
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, authenticated, PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;
