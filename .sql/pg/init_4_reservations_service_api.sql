--
-- PostgreSQL database dump
--

-- Dumped from database version 17.5 (Debian 17.5-1.pgdg120+1)
-- Dumped by pg_dump version 17.4 (Homebrew)
\connect reservations_service_api;

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: account_promotions; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.account_promotions (
    rec_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    account_id uuid NOT NULL,
    status text NOT NULL,
    usage_type text NOT NULL,
    promo_value numeric(12,4) NOT NULL,
    promo_type text NOT NULL,
    conditions text,
    promo_start timestamp with time zone,
    promo_end timestamp with time zone,
    currency_code text,
    locale_key text
);


ALTER TABLE public.account_promotions OWNER TO doadmin;

--
-- Name: account_promotions_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.account_promotions_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.account_promotions_rec_id_seq OWNER TO doadmin;

--
-- Name: account_promotions_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.account_promotions_rec_id_seq OWNED BY public.account_promotions.rec_id;


--
-- Name: bookings; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.bookings (
    rec_id integer NOT NULL,
    booking_id text NOT NULL,
    guest_id uuid NOT NULL,
    host_id uuid NOT NULL,
    listing_id uuid NOT NULL,
    pricing_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status text NOT NULL,
    check_in_date date NOT NULL,
    check_out_date date NOT NULL,
    pricing_data json NOT NULL,
    listing_data json NOT NULL,
    booking_method text NOT NULL,
    number_of_guests integer DEFAULT 0,
    number_of_infants integer DEFAULT 0,
    number_of_pets integer DEFAULT 0,
    external_booking_data json
);


ALTER TABLE public.bookings OWNER TO doadmin;

--
-- Name: bookings_ledger; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.bookings_ledger (
    rec_id integer NOT NULL,
    booking_id text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.bookings_ledger OWNER TO doadmin;

--
-- Name: bookings_ledger_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.bookings_ledger_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.bookings_ledger_rec_id_seq OWNER TO doadmin;

--
-- Name: bookings_ledger_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.bookings_ledger_rec_id_seq OWNED BY public.bookings_ledger.rec_id;


--
-- Name: bookings_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.bookings_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.bookings_rec_id_seq OWNER TO doadmin;

--
-- Name: bookings_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.bookings_rec_id_seq OWNED BY public.bookings.rec_id;


--
-- Name: duration_notifications; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.duration_notifications (
    rec_id integer NOT NULL,
    to_account uuid NOT NULL,
    start_date date NOT NULL,
    duration integer NOT NULL,
    template_key text NOT NULL,
    data json NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.duration_notifications OWNER TO doadmin;

--
-- Name: duration_notifications_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.duration_notifications_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.duration_notifications_rec_id_seq OWNER TO doadmin;

--
-- Name: duration_notifications_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.duration_notifications_rec_id_seq OWNED BY public.duration_notifications.rec_id;


--
-- Name: global_promotions; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.global_promotions (
    rec_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status text NOT NULL,
    usage_type text NOT NULL,
    promo_value numeric(12,4) NOT NULL,
    promo_type text NOT NULL,
    currency_code text NOT NULL,
    locale_key text NOT NULL,
    conditions text,
    promo_start timestamp with time zone,
    promo_end timestamp with time zone
);


ALTER TABLE public.global_promotions OWNER TO doadmin;

--
-- Name: global_promotions_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.global_promotions_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.global_promotions_rec_id_seq OWNER TO doadmin;

--
-- Name: global_promotions_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.global_promotions_rec_id_seq OWNED BY public.global_promotions.rec_id;


--
-- Name: host_promotions; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.host_promotions (
    rec_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status text NOT NULL,
    usage_type text NOT NULL,
    promo_fee_type text NOT NULL,
    promo_value numeric(12,4) NOT NULL,
    promo_start timestamp with time zone,
    promo_end timestamp with time zone,
    conditions text
);


ALTER TABLE public.host_promotions OWNER TO doadmin;

--
-- Name: host_promotions_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.host_promotions_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.host_promotions_rec_id_seq OWNER TO doadmin;

--
-- Name: host_promotions_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.host_promotions_rec_id_seq OWNED BY public.host_promotions.rec_id;


--
-- Name: property_payout_methods; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.property_payout_methods (
    rec_id integer NOT NULL,
    listing_id uuid NOT NULL,
    account_id uuid NOT NULL,
    stripe_payout_account_id text NOT NULL,
    stripe_payout_method_id text NOT NULL,
    currency_code text NOT NULL,
    type text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    label text NOT NULL,
    last4 text NOT NULL
);


ALTER TABLE public.property_payout_methods OWNER TO doadmin;

--
-- Name: property_payout_methods_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.property_payout_methods_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.property_payout_methods_rec_id_seq OWNER TO doadmin;

--
-- Name: property_payout_methods_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.property_payout_methods_rec_id_seq OWNED BY public.property_payout_methods.rec_id;


--
-- Name: refunds; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.refunds (
    rec_id integer NOT NULL,
    booking_id text NOT NULL,
    refund_id text NOT NULL,
    guest_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status text NOT NULL,
    check_in_date date NOT NULL,
    check_out_date date NOT NULL,
    total_amount numeric(12,4) NOT NULL,
    refund_amount numeric(12,4) NOT NULL,
    currency_code text NOT NULL
);


ALTER TABLE public.refunds OWNER TO doadmin;

--
-- Name: refunds_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.refunds_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.refunds_rec_id_seq OWNER TO doadmin;

--
-- Name: refunds_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.refunds_rec_id_seq OWNED BY public.refunds.rec_id;


--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.schema_migrations (
    version bigint NOT NULL,
    dirty boolean NOT NULL
);


ALTER TABLE public.schema_migrations OWNER TO doadmin;

--
-- Name: schema_seeds; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.schema_seeds (
    version bigint NOT NULL,
    dirty boolean NOT NULL
);


ALTER TABLE public.schema_seeds OWNER TO doadmin;

--
-- Name: stripe_customers; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.stripe_customers (
    rec_id integer NOT NULL,
    account_id uuid NOT NULL,
    stripe_customer_id text NOT NULL,
    currency_code text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.stripe_customers OWNER TO doadmin;

--
-- Name: stripe_customers_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.stripe_customers_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.stripe_customers_rec_id_seq OWNER TO doadmin;

--
-- Name: stripe_customers_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.stripe_customers_rec_id_seq OWNED BY public.stripe_customers.rec_id;


--
-- Name: stripe_payout_methods; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.stripe_payout_methods (
    rec_id integer NOT NULL,
    account_id uuid NOT NULL,
    stripe_payout_account_id text NOT NULL,
    stripe_payout_method_id text NOT NULL,
    currency_code text NOT NULL,
    type text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    label text NOT NULL,
    last4 text NOT NULL,
    is_default boolean DEFAULT false
);


ALTER TABLE public.stripe_payout_methods OWNER TO doadmin;

--
-- Name: stripe_payout_methods_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.stripe_payout_methods_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.stripe_payout_methods_rec_id_seq OWNER TO doadmin;

--
-- Name: stripe_payout_methods_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.stripe_payout_methods_rec_id_seq OWNED BY public.stripe_payout_methods.rec_id;


--
-- Name: stripe_transactions; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.stripe_transactions (
    rec_id integer NOT NULL,
    booking_id text NOT NULL,
    payment_intent_id text NOT NULL,
    request_id text NOT NULL,
    request_idempotency_key text NOT NULL,
    payload json NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    event_type text NOT NULL
);


ALTER TABLE public.stripe_transactions OWNER TO doadmin;

--
-- Name: stripe_transactions_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.stripe_transactions_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.stripe_transactions_rec_id_seq OWNER TO doadmin;

--
-- Name: stripe_transactions_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.stripe_transactions_rec_id_seq OWNED BY public.stripe_transactions.rec_id;


--
-- Name: voucherify_referrals; Type: TABLE; Schema: public; Owner: doadmin
--

CREATE TABLE public.voucherify_referrals (
    rec_id integer NOT NULL,
    account_id uuid NOT NULL,
    wallet_id text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status text DEFAULT 'active'::text NOT NULL
);


ALTER TABLE public.voucherify_referrals OWNER TO doadmin;

--
-- Name: voucherify_referrals_rec_id_seq; Type: SEQUENCE; Schema: public; Owner: doadmin
--

CREATE SEQUENCE public.voucherify_referrals_rec_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.voucherify_referrals_rec_id_seq OWNER TO doadmin;

--
-- Name: voucherify_referrals_rec_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: doadmin
--

ALTER SEQUENCE public.voucherify_referrals_rec_id_seq OWNED BY public.voucherify_referrals.rec_id;


--
-- Name: account_promotions rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.account_promotions ALTER COLUMN rec_id SET DEFAULT nextval('public.account_promotions_rec_id_seq'::regclass);


--
-- Name: bookings rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.bookings ALTER COLUMN rec_id SET DEFAULT nextval('public.bookings_rec_id_seq'::regclass);


--
-- Name: bookings_ledger rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.bookings_ledger ALTER COLUMN rec_id SET DEFAULT nextval('public.bookings_ledger_rec_id_seq'::regclass);


--
-- Name: duration_notifications rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.duration_notifications ALTER COLUMN rec_id SET DEFAULT nextval('public.duration_notifications_rec_id_seq'::regclass);


--
-- Name: global_promotions rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.global_promotions ALTER COLUMN rec_id SET DEFAULT nextval('public.global_promotions_rec_id_seq'::regclass);


--
-- Name: host_promotions rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.host_promotions ALTER COLUMN rec_id SET DEFAULT nextval('public.host_promotions_rec_id_seq'::regclass);


--
-- Name: property_payout_methods rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_payout_methods ALTER COLUMN rec_id SET DEFAULT nextval('public.property_payout_methods_rec_id_seq'::regclass);


--
-- Name: refunds rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.refunds ALTER COLUMN rec_id SET DEFAULT nextval('public.refunds_rec_id_seq'::regclass);


--
-- Name: stripe_customers rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.stripe_customers ALTER COLUMN rec_id SET DEFAULT nextval('public.stripe_customers_rec_id_seq'::regclass);


--
-- Name: stripe_payout_methods rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.stripe_payout_methods ALTER COLUMN rec_id SET DEFAULT nextval('public.stripe_payout_methods_rec_id_seq'::regclass);


--
-- Name: stripe_transactions rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.stripe_transactions ALTER COLUMN rec_id SET DEFAULT nextval('public.stripe_transactions_rec_id_seq'::regclass);


--
-- Name: voucherify_referrals rec_id; Type: DEFAULT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.voucherify_referrals ALTER COLUMN rec_id SET DEFAULT nextval('public.voucherify_referrals_rec_id_seq'::regclass);


--
-- Name: account_promotions account_promotions_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.account_promotions
    ADD CONSTRAINT account_promotions_pkey PRIMARY KEY (rec_id);


--
-- Name: bookings_ledger bookings_ledger_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.bookings_ledger
    ADD CONSTRAINT bookings_ledger_pkey PRIMARY KEY (rec_id);


--
-- Name: bookings bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_pkey PRIMARY KEY (rec_id);


--
-- Name: duration_notifications duration_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.duration_notifications
    ADD CONSTRAINT duration_notifications_pkey PRIMARY KEY (rec_id);


--
-- Name: global_promotions global_promotions_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.global_promotions
    ADD CONSTRAINT global_promotions_pkey PRIMARY KEY (rec_id);


--
-- Name: host_promotions host_promotions_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.host_promotions
    ADD CONSTRAINT host_promotions_pkey PRIMARY KEY (rec_id);


--
-- Name: property_payout_methods property_payout_methods_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.property_payout_methods
    ADD CONSTRAINT property_payout_methods_pkey PRIMARY KEY (rec_id);


--
-- Name: refunds refunds_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_pkey PRIMARY KEY (rec_id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: schema_seeds schema_seeds_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.schema_seeds
    ADD CONSTRAINT schema_seeds_pkey PRIMARY KEY (version);


--
-- Name: stripe_customers stripe_customers_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.stripe_customers
    ADD CONSTRAINT stripe_customers_pkey PRIMARY KEY (rec_id);


--
-- Name: stripe_payout_methods stripe_payout_methods_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.stripe_payout_methods
    ADD CONSTRAINT stripe_payout_methods_pkey PRIMARY KEY (rec_id);


--
-- Name: stripe_transactions stripe_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.stripe_transactions
    ADD CONSTRAINT stripe_transactions_pkey PRIMARY KEY (rec_id);


--
-- Name: voucherify_referrals voucherify_referrals_pkey; Type: CONSTRAINT; Schema: public; Owner: doadmin
--

ALTER TABLE ONLY public.voucherify_referrals
    ADD CONSTRAINT voucherify_referrals_pkey PRIMARY KEY (rec_id);


--
-- Name: ap_account_id_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX ap_account_id_idx ON public.account_promotions USING btree (account_id);


--
-- Name: ap_status_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX ap_status_idx ON public.account_promotions USING btree (status);


--
-- Name: gp_promo_end_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX gp_promo_end_idx ON public.global_promotions USING btree (promo_end);


--
-- Name: gp_status_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX gp_status_idx ON public.global_promotions USING btree (status);


--
-- Name: host_promotions_status_idx; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX host_promotions_status_idx ON public.host_promotions USING btree (status);


--
-- Name: idx_b_guest_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_b_guest_id ON public.bookings USING btree (guest_id);


--
-- Name: idx_b_host_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_b_host_id ON public.bookings USING btree (host_id);


--
-- Name: idx_b_listing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_b_listing_id ON public.bookings USING btree (listing_id);


--
-- Name: idx_b_pricing_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_b_pricing_id ON public.bookings USING btree (pricing_id);


--
-- Name: idx_bl_booking_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_bl_booking_id ON public.bookings_ledger USING btree (booking_id);


--
-- Name: idx_r_booking_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_r_booking_id ON public.refunds USING btree (booking_id);


--
-- Name: idx_r_refund_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_r_refund_id ON public.refunds USING btree (refund_id);


--
-- Name: idx_rik_bi_booking_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_rik_bi_booking_id ON public.stripe_transactions USING btree (booking_id, request_idempotency_key);


--
-- Name: idx_rik_booking_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_rik_booking_id ON public.stripe_transactions USING btree (request_idempotency_key);


--
-- Name: idx_sc_account_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_sc_account_id ON public.stripe_customers USING btree (account_id);


--
-- Name: idx_sc_strip_customer_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_sc_strip_customer_id ON public.stripe_customers USING btree (stripe_customer_id);


--
-- Name: idx_st_booking_id; Type: INDEX; Schema: public; Owner: doadmin
--

CREATE INDEX idx_st_booking_id ON public.stripe_transactions USING btree (booking_id);


--
-- PostgreSQL database dump complete
--

