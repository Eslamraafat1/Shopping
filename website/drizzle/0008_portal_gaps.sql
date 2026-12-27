CREATE TABLE "seal_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text NOT NULL,
	"requested_by" text,
	"quantity" integer NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"first_number" text,
	"last_number" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "notification_preferences" (
	"user_id" text PRIMARY KEY NOT NULL,
	"quiet_start_min" integer DEFAULT 1320 NOT NULL,
	"quiet_end_min" integer DEFAULT 480 NOT NULL,
	"daily_notification_limit" integer DEFAULT 6 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "incidents" ADD COLUMN "client_key" text;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "recipient_locale" text DEFAULT 'ar' NOT NULL;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "network_stage" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "network_group" text;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "charged" bigint;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "personal_data_removed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "seal_requests" ADD CONSTRAINT "seal_requests_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seal_requests" ADD CONSTRAINT "seal_requests_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "seal_requests_status_idx" ON "seal_requests" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "seal_requests_open_unique" ON "seal_requests" USING btree ("company_id") WHERE "seal_requests"."status" = 'open';--> statement-breakpoint
CREATE UNIQUE INDEX "trust_events_once_unique" ON "trust_events" USING btree ("commuter_id","shipment_id","reason") WHERE "trust_events"."reason" in ('cash_settled_on_time', 'cash_overdue', 'no_show_after_accept', 'seal_broken_at_fault', 'parcel_lost_at_fault');--> statement-breakpoint
CREATE UNIQUE INDEX "incidents_client_key_unique" ON "incidents" USING btree ("shipment_id","client_key");--> statement-breakpoint
-- Quiet hours move from the commuter to the person, so nobody loses what they chose.
INSERT INTO "notification_preferences" ("user_id", "quiet_start_min", "quiet_end_min", "daily_notification_limit")
SELECT c."user_id", w."quiet_start_min", w."quiet_end_min", w."daily_notification_limit" FROM "work_preferences" w JOIN "commuters" c ON c."id" = w."commuter_id"
ON CONFLICT DO NOTHING;--> statement-breakpoint
ALTER TABLE "work_preferences" DROP COLUMN "quiet_start_min";--> statement-breakpoint
ALTER TABLE "work_preferences" DROP COLUMN "quiet_end_min";--> statement-breakpoint
ALTER TABLE "work_preferences" DROP COLUMN "daily_notification_limit";--> statement-breakpoint
-- A handover record still cannot be changed or deleted. The retention job may only clear where it happened and its photo.
CREATE FUNCTION custody_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.lat IS NULL AND NEW.lng IS NULL AND NEW.photo_key IS NULL
    AND (to_jsonb(NEW) - 'lat' - 'lng' - 'photo_key') = (to_jsonb(OLD) - 'lat' - 'lng' - 'photo_key') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE = 'restrict_violation';
END $$;
--> statement-breakpoint
DROP TRIGGER custody_records_append_only ON custody_records;
--> statement-breakpoint
CREATE TRIGGER custody_records_append_only BEFORE UPDATE OR DELETE ON custody_records FOR EACH ROW EXECUTE FUNCTION custody_guard();
