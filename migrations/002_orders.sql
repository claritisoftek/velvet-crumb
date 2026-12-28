CREATE TABLE store_orders (id text PRIMARY KEY,created timestamptz DEFAULT now() NOT NULL,status text NOT NULL,email text NOT NULL,body text NOT NULL);
