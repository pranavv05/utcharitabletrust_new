-- Parent's / guardian's name on every person, required, and the blood group dropped from the person form.
--
-- * adds customers.guardian_name (existing people have none until someone edits them);
-- * admin_person_save now requires the name when adding or editing a person, and no longer reads or writes the
--   blood group (any blood group already stored is left untouched);
-- * merging two people keeps the guardian name of whichever record has one.
BEGIN;

ALTER TABLE legacy_trust.customers ADD COLUMN IF NOT EXISTS guardian_name varchar(120) DEFAULT NULL;

CREATE OR REPLACE FUNCTION public.admin_person_save(p_data jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_id text:=nullif(p_data->>'id','');
 v_name text:=btrim(regexp_replace(coalesce(p_data->>'name',''),'[[:space:]]+',' ','g'));
 v_phone text:=btrim(regexp_replace(coalesce(p_data->>'phone',''),'[[:space:]]+',' ','g'));
 v_email text:=lower(btrim(coalesce(p_data->>'email','')));
 v_address text:=btrim(coalesce(p_data->>'address',''));
 v_guardian text:=btrim(regexp_replace(coalesce(p_data->>'guardian_name',''),'[[:space:]]+',' ','g'));
 v_confirm boolean:=coalesce(nullif(p_data->>'confirm_similar','')::boolean,false);
 cur legacy_trust.customers;exact record;matches jsonb;new_id text;new_status text;changed boolean:=true;
BEGIN
 PERFORM trust_admin.require_staff(true);
 IF length(v_name)<2 OR length(v_name)>120 OR v_name ~ '^[0-9[:punct:][:space:]]+$' THEN RAISE EXCEPTION 'Enter the person''s full name';END IF;
 IF v_phone !~ '^[+0-9 ()-]{10,20}$' OR length(regexp_replace(v_phone,'[^0-9]','','g')) NOT BETWEEN 10 AND 15 THEN RAISE EXCEPTION 'Enter a valid phone number with 10 to 15 digits';END IF;
 IF length(v_email)>254 OR v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN RAISE EXCEPTION 'Enter a valid email address';END IF;
 IF length(v_address)>400 THEN RAISE EXCEPTION 'The address is too long';END IF;
 IF length(v_guardian)<2 OR length(v_guardian)>120 OR v_guardian ~ '^[0-9[:punct:][:space:]]+$' THEN RAISE EXCEPTION 'Enter the parent''s or guardian''s name';END IF;
 IF v_id IS NOT NULL THEN
  SELECT * INTO cur FROM legacy_trust.customers WHERE id=v_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Person not found';END IF;
  changed:=trust_admin.name_key(cur.name)<>trust_admin.name_key(v_name) OR trust_admin.phone_key(cur.phone)<>trust_admin.phone_key(v_phone) OR lower(cur.email)<>v_email;
 END IF;
 PERFORM pg_advisory_xact_lock(hashtext('person:'||trust_admin.name_key(v_name)||':'||trust_admin.phone_key(v_phone)));
 IF changed THEN
  SELECT o.id,o.name,o."customerId",o.phone,o.email,o.status INTO exact FROM legacy_trust.customers o
   WHERE o.id IS DISTINCT FROM v_id AND trust_admin.name_key(o.name)=trust_admin.name_key(v_name) AND trust_admin.phone_key(o.phone)=trust_admin.phone_key(v_phone) LIMIT 1;
  IF FOUND THEN
   RETURN jsonb_build_object('status','exists','person',jsonb_build_object('id',exact.id,'name',exact.name,'customerId',exact."customerId",'phone',exact.phone,'email',exact.email,'archived',exact.status='inactive'));
  END IF;
  IF NOT v_confirm THEN
   SELECT coalesce(jsonb_agg(m),'[]'::jsonb) INTO matches FROM (
    SELECT jsonb_build_object('id',o.id,'name',o.name,'customerId',o."customerId",'phone',o.phone,'email',o.email,'archived',o.status='inactive',
     'reason',array_to_string(array_remove(ARRAY[CASE WHEN trust_admin.phone_key(o.phone)=trust_admin.phone_key(v_phone) THEN 'same phone number' END,CASE WHEN lower(o.email)=v_email THEN 'same email' END,CASE WHEN trust_admin.name_key(o.name)=trust_admin.name_key(v_name) THEN 'same name' END],NULL),', ')) AS m
    FROM legacy_trust.customers o
    WHERE o.id IS DISTINCT FROM v_id AND (trust_admin.phone_key(o.phone)=trust_admin.phone_key(v_phone) OR lower(o.email)=v_email OR trust_admin.name_key(o.name)=trust_admin.name_key(v_name))
    ORDER BY o.created_at DESC NULLS LAST LIMIT 8) s;
   IF jsonb_array_length(matches)>0 THEN RETURN jsonb_build_object('status','similar','matches',matches);END IF;
  END IF;
 END IF;
 IF v_id IS NULL THEN
  new_id:=gen_random_uuid()::text;
  INSERT INTO legacy_trust.customers(id,"customerId",name,email,phone,address,guardian_name,type,status,created_at,updated_at)
   VALUES(new_id,'UTC-P-'||trust_admin.next_reference(),v_name,v_email,v_phone,nullif(v_address,''),v_guardian,'customer','active',now(),now());
  PERFORM trust_admin.log_event('create','people',new_id,'People record created · '||v_name);
  RETURN jsonb_build_object('status','created','id',new_id,'customerId',(SELECT "customerId" FROM legacy_trust.customers WHERE id=new_id));
 END IF;
 new_status:=coalesce(nullif(p_data->>'status',''),cur.status);
 IF new_status NOT IN ('active','inactive') THEN RAISE EXCEPTION 'Invalid status';END IF;
 IF new_status='inactive' AND cur.status<>'inactive' AND EXISTS(SELECT 1 FROM legacy_trust.bookings WHERE customer_id=v_id AND status IN ('issue','partial_return')) THEN RAISE EXCEPTION 'Resolve outstanding loans before archiving this person';END IF;
 UPDATE legacy_trust.customers SET name=v_name,email=v_email,phone=v_phone,address=nullif(v_address,''),guardian_name=v_guardian,status=new_status,updated_at=now() WHERE id=v_id;
 PERFORM trust_admin.log_event('update','people',v_id,'People record updated · '||v_name);
 RETURN jsonb_build_object('status','updated','id',v_id,'customerId',cur."customerId");
END $$;

DO $m$
DECLARE def text;
BEGIN
 SELECT pg_get_functiondef('public.admin_merge_people(jsonb)'::regprocedure) INTO def;
 IF position('"bloodGroup"=coalesce(nullif(k."bloodGroup",''''),r."bloodGroup"),updated_at=now()' IN def)=0 THEN RAISE EXCEPTION 'admin_merge_people changed; update this migration';END IF;
 def:=replace(def,'"bloodGroup"=coalesce(nullif(k."bloodGroup",''''),r."bloodGroup"),updated_at=now()','"bloodGroup"=coalesce(nullif(k."bloodGroup",''''),r."bloodGroup"),guardian_name=coalesce(nullif(k.guardian_name,''''),r.guardian_name),updated_at=now()');
 EXECUTE def;
END $m$;

NOTIFY pgrst,'reload schema';
COMMIT;
