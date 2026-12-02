import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { beforeAll, afterAll, beforeEach, afterEach, expect, it } from "vitest";
let db: PGlite;
const org = "10000000-0000-4000-8000-000000000001";
const other = "10000000-0000-4000-8000-000000000002";
const uid = "20000000-0000-4000-8000-000000000001";
const p1 = "30000000-0000-4000-8000-000000000001";
const p2 = "30000000-0000-4000-8000-000000000002";
const section = "40000000-0000-4000-8000-000000000001";
const query = async (sql: string) => (await db.query(sql)).rows;
const rejected = async (sql: string, message?: string) => {
  await db.exec("SAVEPOINT expected_rejection");
  try {
    await expect(query(sql)).rejects.toThrow(message);
  } finally {
    await db.exec("ROLLBACK TO expected_rejection; RELEASE expected_rejection;");
  }
};
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
 CREATE SCHEMA auth; CREATE SCHEMA storage;
 CREATE TABLE auth.users(id uuid PRIMARY KEY,email text);
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;
 CREATE TABLE storage.objects(id uuid DEFAULT gen_random_uuid() PRIMARY KEY,bucket_id text,name text);
 ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
 CREATE FUNCTION storage.foldername(text) RETURNS text[] LANGUAGE sql AS $$ SELECT (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
 GRANT USAGE ON SCHEMA auth,storage TO authenticated,anon,service_role;
 GRANT ALL ON storage.objects TO authenticated,service_role;`);
  const dir = new URL("../../../drizzle/migrations/", import.meta.url);
  for (const file of readdirSync(dir)
    .filter((x) => /^\d{4}_.+\.sql$/.test(x))
    .sort())
    await db.exec(readFileSync(new URL(file, dir), "utf8"));
}, 60000);
afterAll(async () => {
  await db?.close();
});
beforeEach(async () => {
  await db.exec(`BEGIN;
 INSERT INTO auth.users(id,email) VALUES('${uid}','synthetic@example.invalid');
 INSERT INTO organizations(id,name) VALUES('${org}','Synthetic'),('${other}','Other');
 INSERT INTO organization_members(organization_id,user_id,role) VALUES('${org}','${uid}','owner');
 SELECT set_config('request.jwt.claim.sub','${uid}',true);
 INSERT INTO properties(id,organization_id,name,slug) VALUES('${p1}','${org}','Delete me','delete-me'),('${p2}','${org}','Keep me','keep-me');
 UPDATE properties SET status='archived' WHERE id='${p2}';
 INSERT INTO guide_sections(id,property_id,section_key,title) VALUES('${section}','${p1}','welcome','Welcome');
 INSERT INTO guide_sections(property_id,section_key,title) VALUES('${p2}','welcome','Welcome');`);
});
afterEach(async () => {
  await db.exec("ROLLBACK;");
});
it("keeps authoring originals and stay defaults private, sanitizing snapshots, translations and media", async () => {
  await db.exec(`
    UPDATE guide_sections SET content='{"items":[{"label":"Horaires","text":"Arrivée à 16 h"},{"label":"Mot de passe","text":"SYNTHETIC_WIFI"},{"label":"Consigne","text":"SYNTHETIC_PRIVATE","visibility":"private"}]}' WHERE id='${section}';
    INSERT INTO guide_section_translations(section_id,locale,title,content,source_updated_at)
    VALUES('${section}','en','Welcome','{"items":[{"label":"Details","text":"SYNTHETIC_PRIVATE"}]}',now());
    INSERT INTO section_media(organization_id,property_id,section_id,media_type,storage_path,mime_type,file_size)
    VALUES('${org}','${p1}','${section}','image','${org}/${p1}/${section}/private.webp','image/webp',100);
    INSERT INTO guide_sections(property_id,section_key,title,content) VALUES('${p1}','wifi','Wi-Fi','{"items":[{"label":"Réseau","text":"SYNTHETIC_NETWORK"},{"label":"Mot de passe","text":"SYNTHETIC_WIFI"}]}');
    SELECT publish_property('${p1}');
  `);
  const raw = JSON.stringify(
    await query(`SELECT guide FROM property_publications WHERE property_id='${p1}'`),
  );
  expect(raw).toContain("Arrivée à 16 h");
  expect(raw).not.toContain("SYNTHETIC_");
  expect(raw).not.toContain("private.webp");
  expect(
    JSON.stringify(await query(`SELECT content FROM guide_sections WHERE id='${section}'`)),
  ).toContain("SYNTHETIC_WIFI");
  await db.exec("SET LOCAL ROLE authenticated");
  expect(JSON.stringify(await query(`SELECT get_guest_stay_defaults('${p1}')`))).toContain(
    "SYNTHETIC_PRIVATE",
  );
  await rejected(
    `SELECT get_guest_stay_defaults('${p2}')`.replace(p2, "00000000-0000-4000-8000-000000000099"),
    "not allowed",
  );
  await db.exec("SET LOCAL ROLE anon");
  const response = JSON.stringify(await query("SELECT get_public_guide('delete-me')"));
  expect(response).toContain("Arrivée à 16 h");
  expect(response).not.toContain("SYNTHETIC_");
  await rejected(`SELECT get_guest_stay_defaults('${p1}')`, "permission denied");
  await rejected("SELECT * FROM publication_private_archives", "permission denied");
  await rejected("SELECT get_public_guide_snapshot_internal('delete-me')", "permission denied");
  await rejected("SELECT build_public_guide_authoring('delete-me')", "permission denied");
});

it("sanitizes direct snapshot writes while preserving the original private authoring data", async () => {
  await db.exec(`SELECT publish_property('${p1}');
    UPDATE property_publications SET guide=jsonb_set(guide,'{sections}',
    '[{"id":"legacy","key":"wifi","title":"Wi-Fi","content":{"password":"SYNTHETIC_SECRET"}},
      {"id":"safe","key":"welcome","title":"Bienvenue","content":{"items":[{"label":"Conseil","text":"SYNTHETIC_PRIVATE","visibility":"private"},{"label":"Public","text":"Bienvenue au soleil"}]}}]') WHERE property_id='${p1}';`);
  const response = JSON.stringify(await query("SELECT get_public_guide('delete-me')"));
  expect(response).not.toContain("SYNTHETIC_");
  expect(response).toContain("Bienvenue au soleil");
});
