ALTER TABLE "work_preferences" ADD COLUMN "on_demand_point_id" text;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "overflowed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "recipient_notified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "work_preferences" ADD CONSTRAINT "work_preferences_on_demand_point_id_points_id_fk" FOREIGN KEY ("on_demand_point_id") REFERENCES "public"."points"("id") ON DELETE no action ON UPDATE no action;