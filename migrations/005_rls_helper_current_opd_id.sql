-- [Oultra29] Migrasi 005: Fungsi helper current_opd_id_or_null() & hardening RLS SI-PANTAU KONSTRUKSI
BEGIN;

CREATE OR REPLACE FUNCTION public.current_opd_id_or_null()
RETURNS uuid
LANGUAGE plpgsql
STABLE
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_raw text;
BEGIN
  v_raw := NULLIF(btrim(COALESCE(current_setting('app.current_opd_id', true), '')), '');
  IF v_raw IS NULL THEN
    v_raw := NULLIF(btrim(COALESCE(current_setting('app.opd_id', true), '')), '');
  END IF;
  IF v_raw IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN v_raw::uuid;
EXCEPTION WHEN invalid_text_representation THEN
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.current_opd_id_or_null() FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sipantau_app') THEN
    GRANT EXECUTE ON FUNCTION public.current_opd_id_or_null() TO sipantau_app;
  END IF;
END
$$;

-- Hardening policy tenant isolation berbasis opd_id (mendukung kolom uuid maupun text/varchar)
DO $$
DECLARE
  v_tbl text;
  v_pol text;
  v_udt text;
  v_expr text;
  v_tables text[] := ARRAY[
    'contracts',
    'disbursements',
    'bsre_signing_queue',
    'berita_acara',
    'contract_addendums',
    'progress_reports'
  ];
BEGIN
  FOREACH v_tbl IN ARRAY v_tables LOOP
    IF to_regclass(format('public.%I', v_tbl)) IS NULL THEN
      CONTINUE;
    END IF;

    SELECT c.udt_name INTO v_udt
    FROM information_schema.columns c
    WHERE c.table_schema = 'public' AND c.table_name = v_tbl AND c.column_name = 'opd_id';

    IF v_udt IS NULL THEN
      RAISE NOTICE '[INFO] Tabel public.% tidak memiliki kolom opd_id; lewati policy.', v_tbl;
      CONTINUE;
    END IF;

    IF v_udt = 'uuid' THEN
      v_expr := 'opd_id = public.current_opd_id_or_null()';
    ELSE
      v_expr := 'opd_id = public.current_opd_id_or_null()::text';
    END IF;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', v_tbl);

    FOR v_pol IN
      SELECT pol.polname
      FROM pg_policy pol
      JOIN pg_class rel ON rel.oid = pol.polrelid
      JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
      WHERE nsp.nspname = 'public' AND rel.relname = v_tbl
        AND (pol.polname ILIKE '%tenant%' OR pol.polname ILIKE '%opd%' OR pol.polname ILIKE '%isolation%')
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_pol, v_tbl);
    END LOOP;

    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_tbl || '_opd_isolation', v_tbl);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO sipantau_app USING (%s) WITH CHECK (%s)', v_tbl || '_opd_isolation', v_tbl, v_expr, v_expr);
    RAISE NOTICE '[Oultra29] Policy %.%_opd_isolation aktif (opd_id udt=%).', v_tbl, v_tbl, v_udt;
  END LOOP;
END
$$;

COMMIT;
