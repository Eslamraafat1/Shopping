CREATE FUNCTION announce_shipment() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify('belmarra_live', json_build_object('s', NEW.shipment_id, 'c', NEW.company_id)::text);
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER shipment_events_live AFTER INSERT ON shipment_events FOR EACH ROW EXECUTE FUNCTION announce_shipment();
--> statement-breakpoint
CREATE FUNCTION announce_notification() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify('belmarra_live', json_build_object('u', NEW.user_id)::text);
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER notifications_live AFTER INSERT ON notifications FOR EACH ROW EXECUTE FUNCTION announce_notification();
