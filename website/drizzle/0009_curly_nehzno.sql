ALTER TABLE "companies" ADD COLUMN "verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "company_documents" ADD COLUMN "delete_after" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "pickup_address_id" text;--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_pickup_address_id_pickup_addresses_id_fk" FOREIGN KEY ("pickup_address_id") REFERENCES "public"."pickup_addresses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
UPDATE "companies" SET "verified_at" = "created_at" WHERE "status" = 'verified';
