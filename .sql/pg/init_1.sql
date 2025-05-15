CREATE USER stayapp_local_pg WITH PASSWORD 'staypgpass';

CREATE DATABASE accounts_service_api WITH OWNER doadmin;
\connect accounts_service_api;
SET ROLE doadmin;
GRANT CONNECT ON DATABASE accounts_service_api TO stayapp_local_pg;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO stayapp_local_pg;

CREATE DATABASE inventory_service_api WITH OWNER doadmin;
\connect inventory_service_api;
SET ROLE doadmin;
GRANT CONNECT ON DATABASE inventory_service_api TO stayapp_local_pg;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO stayapp_local_pg;

CREATE DATABASE reservations_service_api WITH OWNER doadmin;
\connect reservations_service_api;
SET ROLE doadmin;
GRANT CONNECT ON DATABASE reservations_service_api TO stayapp_local_pg;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO stayapp_local_pg;
