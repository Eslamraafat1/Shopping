ALTER TABLE "cod_collections" ALTER COLUMN "commuter_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "cod_collections" ADD COLUMN "point_id" text;--> statement-breakpoint
ALTER TABLE "cod_collections" ADD CONSTRAINT "cod_collections_point_id_points_id_fk" FOREIGN KEY ("point_id") REFERENCES "public"."points"("id") ON DELETE no action ON UPDATE no action;